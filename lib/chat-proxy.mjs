import { timingSafeEqual, createHash } from "node:crypto";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function readConfig(env = process.env) {
  const base = (env.EPISI_API_BASE_URL || "").trim().replace(/\/+$/, "");
  const key = env.EPISI_API_ACCESS_KEY || "";
  const demoCode = env.EPISI_DEMO_CODE || "";
  let validUrl = false;
  try {
    const url = new URL(base);
    validUrl =
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname === "/" &&
      (url.protocol === "https:" ||
        (url.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)));
  } catch {}
  return {
    base,
    key,
    demoCode,
    ready:
      validUrl && key.length > 0 && demoCode.length >= 16 && demoCode !== key,
  };
}
const equal = (a, b) =>
  timingSafeEqual(
    createHash("sha256").update(a).digest(),
    createHash("sha256").update(b).digest(),
  );
const fail = (status, code, message, requestId) => ({
  status,
  body: {
    success: false,
    error: { code, message },
    ...(requestId ? { requestId } : {}),
  },
});
export function authorize(provided, config) {
  if (!config.ready)
    return fail(
      503,
      "NOT_CONFIGURED",
      "El servicio aún no está configurado. Contacta al responsable de la demostración.",
    );
  if (
    typeof provided !== "string" ||
    provided.length > 256 ||
    !equal(provided, config.demoCode)
  )
    return fail(401, "ACCESS_DENIED", "Código de acceso incorrecto.");
  return null;
}
export function validate(body) {
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some(
      (k) => !["query", "conversationId", "sessionToken"].includes(k),
    )
  )
    return null;
  if (
    typeof body.query !== "string" ||
    !body.query.trim() ||
    body.query.trim().length > 2000
  )
    return null;
  const { conversationId, sessionToken } = body;
  if (
    conversationId !== undefined &&
    (typeof conversationId !== "string" || !uuid.test(conversationId))
  )
    return null;
  if (
    sessionToken !== undefined &&
    (typeof sessionToken !== "string" ||
      !sessionToken ||
      sessionToken.length > 512)
  )
    return null;
  if (Boolean(conversationId) !== Boolean(sessionToken)) return null;
  return {
    query: body.query.trim(),
    ...(conversationId ? { conversationId, sessionToken } : {}),
  };
}
export async function readJson(request) {
  if (
    !/^application\/json(?:\s*;|$)/i.test(
      request.headers.get("content-type") || "",
    )
  )
    return {
      error: fail(415, "UNSUPPORTED_TYPE", "Envía una solicitud JSON."),
    };
  const max = 12288;
  if (Number(request.headers.get("content-length")) > max)
    return {
      error: fail(413, "TOO_LARGE", "La solicitud es demasiado grande."),
    };
  try {
    const reader = request.body?.getReader();
    if (!reader)
      return { error: fail(400, "INVALID_JSON", "Solicitud vacía.") };
    let bytes = 0;
    const chunks = [];
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > max) {
        await reader.cancel();
        return {
          error: fail(413, "TOO_LARGE", "La solicitud es demasiado grande."),
        };
      }
      chunks.push(Buffer.from(value));
    }
    return { data: JSON.parse(Buffer.concat(chunks).toString("utf8")) };
  } catch {
    return { error: fail(400, "INVALID_JSON", "Solicitud JSON inválida.") };
  }
}
const safeId = (value) =>
  typeof value === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(value)
    ? value
    : undefined;
export async function proxyChat(body, config, fetchImpl = globalThis.fetch) {
  const input = validate(body);
  if (!input)
    return fail(
      400,
      "INVALID_REQUEST",
      "Escribe una consulta de 1 a 2000 caracteres y conserva los datos de sesión.",
    );
  try {
    const response = await fetchImpl(`${config.base}/api/v1/chat/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.key}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(input),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(60000),
    });
    const data = await response.json().catch(() => null);
    const id = safeId(data?.requestId);
    if (!response.ok || data?.success !== true) {
      if (response.status === 429)
        return {
          ...fail(
            429,
            "RATE_LIMIT",
            "El asistente alcanzó su cuota de solicitudes. Espera un momento antes de reintentar.",
            id,
          ),
          retryAfter: /^\d{1,5}$/.test(
            response.headers.get("retry-after") || "",
          )
            ? response.headers.get("retry-after")
            : "60",
        };
      if (
        [
          "INVALID_SESSION",
          "SESSION_REQUIRED",
          "INVALID_CONVERSATION",
          "CONVERSATION_NOT_FOUND",
          "SESSION_EXPIRED",
        ].includes(data?.error?.code)
      )
        return fail(
          409,
          "SESSION_EXPIRED",
          "La conversación ya no está disponible. Inicia una nueva conversación.",
          id,
        );
      if (response.status === 504)
        return fail(
          504,
          "TIMEOUT",
          "El asistente tardó demasiado en responder. Puedes reintentar.",
          id,
        );
      if ([401, 403, 503].includes(response.status))
        return fail(
          503,
          "UPSTREAM_UNAVAILABLE",
          "El servicio no está disponible. Contacta al responsable de la aplicación.",
          id,
        );
      if (response.status === 400)
        return fail(
          400,
          "INVALID_REQUEST",
          "No fue posible procesar la consulta. Revisa el mensaje o inicia una nueva conversación.",
          id,
        );
      return fail(
        502,
        "UPSTREAM_ERROR",
        "No se pudo obtener una respuesta del asistente. Intenta nuevamente.",
        id,
      );
    }
    const d = data.data;
    if (
      !d ||
      typeof d.answer !== "string" ||
      !d.answer.trim() ||
      typeof d.messageId !== "string" ||
      typeof d.conversationId !== "string" ||
      !uuid.test(d.conversationId) ||
      typeof d.sessionToken !== "string" ||
      !d.sessionToken ||
      d.sessionToken.length > 512
    )
      return fail(
        502,
        "INVALID_RESPONSE",
        "La respuesta del asistente está incompleta.",
        id,
      );
    const sources = Array.isArray(d.sources)
      ? d.sources
          .filter((s) => s && typeof s.document === "string")
          .map((s) => ({
            document: s.document,
            ...(Number.isFinite(s.score) ? { score: s.score } : {}),
            ...(typeof s.segmentId === "string"
              ? { segmentId: s.segmentId }
              : {}),
            ...(Number.isInteger(s.position) ? { position: s.position } : {}),
          }))
      : [];
    return {
      status: 200,
      body: {
        success: true,
        data: {
          messageId: d.messageId,
          conversationId: d.conversationId,
          sessionToken: d.sessionToken,
          answer: d.answer,
          sources,
          createdAt: typeof d.createdAt === "string" ? d.createdAt : null,
        },
        ...(id ? { requestId: id } : {}),
      },
    };
  } catch (error) {
    return ["TimeoutError", "AbortError"].includes(error?.name)
      ? fail(
          504,
          "TIMEOUT",
          "El asistente tardó demasiado en responder. Puedes reintentar.",
        )
      : fail(
          502,
          "NETWORK_ERROR",
          "No se pudo conectar con la API del asistente.",
        );
  }
}
export function toResponse(result) {
  return Response.json(result.body, {
    status: result.status,
    headers: {
      "Cache-Control": "no-store",
      ...(result.retryAfter ? { "Retry-After": result.retryAfter } : {}),
    },
  });
}

import { NextRequest, NextResponse } from "next/server";
import {
  allowed,
  corsHeaders,
  readConfig,
} from "../../../../lib/proxy-policy.mjs";
export const runtime = "nodejs";
export const maxDuration = 75;
const error = (status: number, code: string, message: string) =>
  NextResponse.json(
    { success: false, error: { code, message } },
    { status, headers: { "Cache-Control": "no-store" } },
  );
type Context = { params: Promise<{ path: string[] }> };
async function handle(req: NextRequest, { params }: Context) {
  let c;
  try {
    c = readConfig(process.env);
  } catch {
    return error(503, "CONFIG", "Configura la conexión con el backend.");
  }
  const path = (await params).path.join("/"),
    method = req.method;
  if (!allowed(method, path))
    return error(404, "NOT_FOUND", "Ruta no encontrada.");
  const cookieName = c.secure ? "__Host-episi_session" : "episi_session";
  const token = req.cookies.get(cookieName)?.value;
  let payload: string | undefined;
  if (method === "POST" || method === "PATCH") {
    if (
      !/^application\/json(?:;|$)/i.test(req.headers.get("content-type") || "")
    )
      return error(415, "CONTENT_TYPE", "Envía JSON.");
    try {
      const reader = req.body?.getReader();
      if (!reader) return error(400, "INVALID_JSON", "Solicitud vacía.");
      let size = 0;
      const parts: Uint8Array[] = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 12288) {
          await reader.cancel();
          return error(413, "TOO_LARGE", "Solicitud demasiado grande.");
        }
        parts.push(value);
      }
      payload = Buffer.concat(parts).toString("utf8");
      JSON.parse(payload);
    } catch {
      return error(400, "INVALID_JSON", "JSON inválido.");
    }
  }
  const url = new URL(c.base + "/api/v1/" + path);
  const page = req.nextUrl.searchParams.get("page");
  if (page && /^\d{1,6}$/.test(page)) url.searchParams.set("page", page);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${c.key}`,
    Accept: "application/json",
  };
  if (token) headers["X-EPISI-Session"] = token;
  if (payload !== undefined) headers["Content-Type"] = "application/json";
  try {
    const upstream = await fetch(url, {
      method,
      headers,
      body: payload,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(65000),
    });
    const result = await upstream.json();
    const login = path === "auth/login" || path === "auth/guest";
    if (login && upstream.ok) {
      const data = result.data;
      if (
        typeof data?.token !== "string" ||
        !/^[A-Za-z0-9_-]{43}$/.test(data.token) ||
        !data.user ||
        !Number.isFinite(Date.parse(data.expiresAt))
      )
        return error(502, "INVALID_RESPONSE", "Respuesta de sesión inválida.");
      const response = NextResponse.json(
        { success: true, data: data.user },
        { status: upstream.status, headers: { "Cache-Control": "no-store" } },
      );
      response.cookies.set(cookieName, data.token, {
        httpOnly: true,
        secure: c.secure,
        sameSite: "lax",
        path: "/",
        expires: new Date(data.expiresAt),
      });
      return response;
    }
    if (path === "auth/logout" && (upstream.ok || upstream.status === 401)) {
      const response = NextResponse.json(
        { success: true, data: {} },
        { headers: { "Cache-Control": "no-store" } },
      );
      response.cookies.set(cookieName, "", {
        httpOnly: true,
        secure: c.secure,
        sameSite: "lax",
        path: "/",
        maxAge: 0,
      });
      return response;
    }
    const response = NextResponse.json(result, {
      status: upstream.status,
      headers: { "Cache-Control": "no-store" },
    });
    return response;
  } catch {
    return error(
      502,
      "UPSTREAM",
      "No se pudo confirmar la respuesta del backend. Actualiza el historial antes de reenviar.",
    );
  }
}
async function withCors(req: NextRequest, context: Context) {
  const response = await handle(req, context);
  for (const [key, value] of Object.entries(
    corsHeaders(req.headers.get("origin")),
  ))
    response.headers.set(key, value);
  return response;
}
export function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(req.headers.get("origin")),
  });
}
export const GET = withCors;
export const POST = withCors;
export const PATCH = withCors;
export const DELETE = withCors;

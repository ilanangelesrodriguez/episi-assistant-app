const id =
  "[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}";
const routes = {
  GET: [
    /^auth\/me$/,
    /^admin\/users$/,
    /^conversations$/,
    new RegExp(`^conversations/${id}/messages$`),
  ],
  POST: [
    /^auth\/(login|guest|logout|password)$/,
    /^admin\/users$/,
    new RegExp(`^admin/users/${id}/password$`),
    /^conversations$/,
    new RegExp(`^conversations/${id}/messages$`),
  ],
  PATCH: [new RegExp(`^(admin/users|conversations)/${id}$`)],
  DELETE: [new RegExp(`^conversations/${id}$`)],
};
export function allowed(method, path) {
  return (routes[method] || []).some((r) => r.test(path));
}
export function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}
export function readConfig(env) {
  const key = env.EPISI_API_ACCESS_KEY || "",
    base = new URL(env.EPISI_API_BASE_URL || "http://localhost:3000"),
    origin = new URL(env.APP_ORIGIN || "http://localhost:3001");
  const safe = (u) =>
    u.protocol === "https:" ||
    (u.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname));
  if (
    key.length < 32 ||
    ![base, origin].every(
      (u) =>
        safe(u) &&
        !u.username &&
        !u.password &&
        !u.search &&
        !u.hash &&
        u.pathname === "/",
    )
  )
    throw Error("Configuración incorrecta");
  return {
    key,
    base: base.origin,
    origin: origin.origin,
    secure: origin.protocol === "https:",
  };
}

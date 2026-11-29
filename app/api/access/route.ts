import { authorize, readConfig, toResponse } from "@/lib/chat-proxy.mjs";
export const runtime = "nodejs";
export async function POST(request: Request) {
  const denied = authorize(request.headers.get("x-episi-access"), readConfig());
  if (denied) return toResponse(denied);
  return Response.json(
    { success: true, data: { authorized: true } },
    { headers: { "Cache-Control": "no-store" } },
  );
}

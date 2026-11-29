import {
  authorize,
  proxyChat,
  readConfig,
  readJson,
  toResponse,
} from "@/lib/chat-proxy.mjs";
export const runtime = "nodejs";
export const maxDuration = 75;
export async function POST(request: Request) {
  const config = readConfig();
  const denied = authorize(request.headers.get("x-episi-access"), config);
  if (denied) return toResponse(denied);
  const parsed = await readJson(request);
  if (parsed.error) return toResponse(parsed.error);
  return toResponse(await proxyChat(parsed.data, config));
}

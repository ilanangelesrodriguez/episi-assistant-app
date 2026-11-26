import type { ChatRequest, ChatResponse } from './chat-types';
export class ChatError extends Error {
  constructor(message: string, public status: number, public code: string, public requestId?: string) { super(message); this.name = 'ChatError'; }
}
async function request<T>(path: string, code: string, payload: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {method:'POST', headers:{'Content-Type':'application/json','X-EPISI-Access':code}, body: JSON.stringify(payload), cache:'no-store', signal});
  const result = await response.json().catch(()=>null);
  if (!response.ok || result?.success !== true) throw new ChatError(result?.error?.message || 'No se pudo conectar con el servicio. Intenta nuevamente.',response.status,result?.error?.code || 'NETWORK_ERROR',result?.requestId);
  return result.data as T;
}
export function verifyAccess(code: string, signal?: AbortSignal) { return request<{authorized: boolean}>('/api/access',code,{},signal); }
export function sendChat(body: ChatRequest, code: string, signal?: AbortSignal) { return request<ChatResponse>('/api/chat',code,body,signal); }

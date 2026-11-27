export type User = {
  id: string;
  name: string;
  email: string | null;
  role: "admin" | "user" | "guest";
  active: boolean;
  mustChangePassword: boolean;
  createdAt: string;
};
export type Conversation = {
  id: string;
  title: string;
  state: "ready" | "uncertain";
  createdAt: string;
  updatedAt: string;
};
export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources: { document: string }[];
  status: "pending" | "complete" | "failed" | "uncertain";
  at: string;
  requestId: string;
};
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  method = "GET",
  data?: object,
): Promise<T> {
  const response = await fetch("/api/episi/" + path, {
    method,
    cache: "no-store",
    ...(method === "POST" || method === "PATCH"
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data ?? {}),
        }
      : {}),
  });
  const r = await response.json().catch(() => null);
  if (!response.ok || !r?.success)
    throw new ApiError(
      r?.error?.message || "No se pudo conectar.",
      response.status,
      r?.error?.code || "NETWORK",
    );
  return r.data as T;
}

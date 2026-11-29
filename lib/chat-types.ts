export type Source = {
  document: string;
  score?: number;
  segmentId?: string;
  position?: number;
};
export type ChatResponse = {
  messageId: string;
  conversationId: string;
  sessionToken: string;
  answer: string;
  sources: Source[];
  createdAt: string | null;
};
export type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  at: string;
};
export type Conversation = {
  id: string;
  title: string;
  messages: Message[];
  conversationId?: string;
  sessionToken?: string;
};
export type ChatRequest = {
  query: string;
  conversationId?: string;
  sessionToken?: string;
};


import api from "./api";

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type ToolActivity = {
  tool: string;
  status: "started" | "completed";
};

export type ChatResponse = {
  reply: string;
  activities: ToolActivity[];
};

export async function sendChatMessage(
  messages: ChatMessage[]
): Promise<ChatResponse> {
  const response = await api.post("/chat", { messages });

  return {
    reply: response.data.reply,
    activities: response.data.activities ?? [],
  };
}

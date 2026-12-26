
import type { ToolActivity } from "../types";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const API_URL = import.meta.env.VITE_API_URL;

export type OrderPreviewData = {
  confirmationId: string;
  restaurant: string;
  items: {
    name: string;
    quantity: number;
    unitPrice: number;
  }[];
  total: number;
  budget: number;
};

export async function sendChatMessage(
  messages: Message[],
  onActivity?: (activity: ToolActivity) => void,
  onOrderPreview?: (preview: OrderPreviewData) => void
): Promise<string> {
  const token = localStorage.getItem("twiggy_token");

  if (!token) {
    throw new Error("Authentication token not found.");
  }

  const response = await fetch(`${API_URL}/chat/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ messages }),
  });

  if (!response.ok) {
    throw new Error(`Chat request failed: ${response.status}`);
  }

  if (!response.body) {
    throw new Error("Streaming response is unavailable.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let finalReply = "";

  const processEvent = (rawEvent: string) => {
    let eventName = "";
    let eventData = "";

    for (const line of rawEvent.split("\n")) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      }

      if (line.startsWith("data:")) {
        eventData += line.slice(5).trim();
      }
    }

    if (!eventName || !eventData) return;

    const data = JSON.parse(eventData);

    if (eventName === "tool_activity") {
      onActivity(data as ToolActivity);
    }

    if (eventName === "reply") {
      finalReply = data.reply;
    }
    if (eventName === "order_preview") {
  onOrderPreview?.(JSON.parse(data) as OrderPreviewData);
}
    if (eventName === "error") {
      throw new Error(data.message || "AI processing failed.");
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split("\n\n");
      buffer = events.pop() ?? "";

      for (const event of events) {
        processEvent(event);
      }
    }

    buffer += decoder.decode();

    if (buffer.trim()) {
      processEvent(buffer);
    }

    if (!finalReply) {
      throw new Error("The AI did not return a response.");
    }

    return finalReply;
  } finally {
    reader.releaseLock();
  }
}

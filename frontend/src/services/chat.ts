
import type { Message, ToolActivity } from "../types";

export type { ToolActivity };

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
  deliveryAddress?: string | null;
  estimatedDeliveryMinutes?: number | null;
};

const API_URL = import.meta.env.VITE_API_URL;

export async function sendChatMessage(
  messages: Pick<Message, "role" | "content">[],
  onActivity?: (activity: ToolActivity) => void,
  onOrderPreview?: (preview: OrderPreviewData) => void
): Promise<{ reply: string }> {
  const token = localStorage.getItem("twiggy_token");

  if (!token) {
    throw new Error("Authentication token not found.");
  }

  if (!API_URL) {
    throw new Error("VITE_API_URL is not configured.");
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
    const dataLines: string[] = [];

    for (const line of rawEvent.split(/\r?\n/)) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }

    if (!eventName || dataLines.length === 0) return;

    const data = JSON.parse(dataLines.join("\n"));

    switch (eventName) {
      case "tool_activity":
        onActivity?.(data as ToolActivity);
        break;

      case "order_preview":
        // The backend already sends this as a JSON object.
        onOrderPreview?.(data as OrderPreviewData);
        break;

      case "reply":
        finalReply = data.reply;
        break;

      case "error":
        throw new Error(data.message || "AI processing failed.");
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split(/\r?\n\r?\n/);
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

    return { reply: finalReply };
  } finally {
    reader.releaseLock();
  }
}

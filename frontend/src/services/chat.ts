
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

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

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
      Accept: "text/event-stream",
    },
    body: JSON.stringify({ messages }),
  });

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Chat request failed (${response.status}): ${
        errorText || response.statusText
      }`
    );
  }

  if (!response.body) {
    throw new Error("Streaming response is unavailable.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  let buffer = "";
  let finalReply = "";

  const processEvent = (rawEvent: string): void => {
    let eventName = "";
    const dataLines: string[] = [];

    for (const line of rawEvent.split(/\r?\n/)) {
      if (line.startsWith("event:")) {
        eventName = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        dataLines.push(line.slice(5).trimStart());
      }
    }

    if (!eventName || dataLines.length === 0) {
      return;
    }

    let data: Record<string, unknown>;

    try {
      data = JSON.parse(dataLines.join("\n")) as Record<
        string,
        unknown
      >;
    } catch {
      throw new Error("Invalid JSON received from the AI server.");
    }

    switch (eventName) {
      case "tool_activity": {
        onActivity?.(data as unknown as ToolActivity);
        break;
      }

      case "order_preview": {
        onOrderPreview?.(data as unknown as OrderPreviewData);
        break;
      }

      case "reply": {
        if (typeof data.reply === "string") {
          finalReply = data.reply;
        }
        break;
      }

      case "error": {
        throw new Error(
          typeof data.message === "string"
            ? data.message
            : "AI processing failed."
        );
      }

      default:
        // Ignore unrecognized SSE event types.
        break;
    }
  };

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split(/\r?\n\r?\n/);

      buffer = events.pop() ?? "";

      for (const event of events) {
        if (event.trim()) {
          processEvent(event);
        }
      }
    }

    // Flush any remaining decoded data.
    buffer += decoder.decode();

    if (buffer.trim()) {
      processEvent(buffer);
    }

    if (!finalReply.trim()) {
      throw new Error("The AI did not return a response.");
    }

    return { reply: finalReply };
  } finally {
    reader.releaseLock();
  }
}

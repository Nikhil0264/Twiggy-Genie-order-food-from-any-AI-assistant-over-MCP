
import { Router, type Request, type Response } from "express";

import {
  processUserMessage,
  type OrderPreviewData,
} from "../services/aiService.js";

import type {
  ChatCompletionMessageParam,
} from "groq-sdk/resources/chat/completions";

const router = Router();

router.post("/chat/stream", async (req: Request, res: Response) => {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  const token = authorization.slice("Bearer ".length).trim();

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Invalid authentication token",
    });
  }

  const { messages } = req.body as {
    messages?: ChatCompletionMessageParam[];
  };

  if (
    !Array.isArray(messages) ||
    messages.length === 0 ||
    messages.length > 50 ||
    messages.some((message) => {
      if (
        !message ||
        typeof message !== "object" ||
        !("role" in message) ||
        !("content" in message)
      ) {
        return true;
      }

      return (
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        message.content.length > 10000
      );
    })
  ) {
    return res.status(400).json({
      success: false,
      message: "Invalid conversation messages",
    });
  }

  if (messages[messages.length - 1]?.role !== "user") {
    return res.status(400).json({
      success: false,
      message: "The latest message must be from the user",
    });
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");

  res.flushHeaders();

  const sendEvent = (event: string, data: unknown) => {
    if (!res.destroyed && !res.writableEnded) {
      res.write(
        `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
      );
    }
  };

  try {
    const reply = await processUserMessage(
      token,
      messages,
      (activity) => {
        sendEvent("tool_activity", activity);
      },
      (preview: OrderPreviewData) => {
        sendEvent("order_preview", preview);
      }
    );

    sendEvent("reply", { reply });
    sendEvent("done", { success: true });
  } catch (error) {
    console.error("Streaming chat error:", error);

    sendEvent("error", {
      message: "Unable to process your message",
    });
  } finally {
    if (!res.destroyed && !res.writableEnded) {
      res.end();
    }
  }
});

export default router;

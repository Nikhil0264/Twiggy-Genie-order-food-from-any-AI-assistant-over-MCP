
import { Router, type Request, type Response } from "express";
import { processUserMessage } from "../services/aiService.ts";
import type { ChatMessage } from "../services/groqService.ts";

const router = Router();

router.post("/chat", async (req: Request, res: Response) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Authentication required",
      });
    }

    const userToken = authorization;

    const { messages } = req.body as {
      messages: ChatMessage[];
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Conversation messages are required",
      });
    }

    const invalidMessage = messages.some(
      (message) =>
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string"
    );

    if (invalidMessage) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation format",
      });
    }

    const activities: {
  tool: string;
  status: "started" | "completed";
}[] = [];

const reply = await processUserMessage(
  userToken,
  messages,
  (activity) => activities.push(activity)
);

    return res.json({
  success: true,
  reply,
  activities,
});
  } catch (error) {
    console.error("AI chat error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process your message",
    });
  }
});

export default router;

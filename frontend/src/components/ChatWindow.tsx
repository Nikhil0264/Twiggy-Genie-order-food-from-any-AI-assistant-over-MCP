
import { useState } from "react";
import { CheckCircle2, LoaderCircle, Wrench } from "lucide-react";

import { sendChatMessage, type ToolActivity } from "../services/chat";
import type { Message } from "../types";

import ChatInput from "./ChatInput";
import Header from "./Header";
import { useCart } from "../context/CartContext";

function formatToolName(name: string) {
  return name.replaceAll("_", " ").replace(/\b\w/g, (letter) =>
    letter.toUpperCase()
  );
}

function ChatWindow() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hello! I'm Twiggy Genie. What would you like to eat today?",
      timestamp: new Date(),
    },
  ]);

  const [activities, setActivities] = useState<ToolActivity[]>([]);
  const [loading, setLoading] = useState(false);

  const { refreshCart } = useCart();

  const handleSend = async (content: string) => {
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content,
      timestamp: new Date(),
    };

    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setActivities([]);
    setLoading(true);

    try {
      const response = await sendChatMessage(
        updatedMessages.map((message) => ({
          role: message.role,
          content: message.content,
        }))
      );

      setActivities(response.activities);

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: response.reply,
          timestamp: new Date(),
        },
      ]);

      await refreshCart();
    } catch (error) {
      console.error("Chat error:", error);

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            "Sorry, I couldn't process that request. Please try again.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Header />

      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${
              message.role === "user"
                ? "justify-end"
                : "justify-start"
            }`}
          >
            <div
              className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm ${
                message.role === "user"
                  ? "bg-orange-500 text-white"
                  : "bg-white text-slate-800 shadow-sm"
              }`}
            >
              {message.content}
            </div>
          </div>
        ))}

        {activities.length > 0 && (
          <div className="max-w-[80%] space-y-2 rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <Wrench size={14} />
              AI tool activity
            </div>

            {activities.map((activity, index) => (
              <div
                key={`${activity.tool}-${index}`}
                className="flex items-center gap-2 text-xs text-slate-600"
              >
                {activity.status === "completed" ? (
                  <CheckCircle2 size={14} className="text-green-600" />
                ) : (
                  <LoaderCircle size={14} className="animate-spin" />
                )}

                <span>
                  {formatToolName(activity.tool)} — {activity.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {loading && (
          <div className="text-sm text-slate-500">
            Twiggy Genie is thinking...
          </div>
        )}
      </div>

      <ChatInput onSend={handleSend} disabled={loading} />
    </div>
  );
}

export default ChatWindow;

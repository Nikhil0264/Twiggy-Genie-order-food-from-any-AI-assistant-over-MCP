
import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  Wrench,
} from "lucide-react";

import OrderTracking from "./OrderTracking";
import OrderPreview from "./OrderPreview";
import ChatInput from "./ChatInput";
import OrderLookup from "./OrderLookup";

import {
  sendChatMessage,
  type ToolActivity,
  type OrderPreviewData,
} from "../services/chat";

import { placeOrder } from "../services/orders";
import type { Message } from "../types";

import { useCart } from "../context/useCart";

function formatToolName(name: string) {
  return name
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

type ChatWindowProps = {
  initialPrompt?: { id: number; text: string } | null;
  onInitialPromptConsumed?: () => void;
};

function ChatWindow({ initialPrompt = null, onInitialPromptConsumed }: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = localStorage.getItem("twiggy_chat_history");
      if (saved) {
        const parsed = JSON.parse(saved) as Array<Omit<Message, "timestamp"> & { timestamp: string | Date }>;
        if (Array.isArray(parsed)) {
          return parsed
            .filter((message) =>
              message &&
              typeof message.id === "string" &&
              (message.role === "user" || message.role === "assistant") &&
              typeof message.content === "string"
            )
            .map((message) => ({ ...message, timestamp: new Date(message.timestamp) }));
        }
      }
    } catch (error) {
      console.warn("Could not restore chat history:", error);
    }

    return [{
      id: "welcome",
      role: "assistant",
      content: "Hello! I'm Twiggy Genie. What would you like to eat today?",
      timestamp: new Date(),
    }];
  });

  const [orderPreview, setOrderPreview] =
    useState<OrderPreviewData | null>(null);

  const [trackingOrderId, setTrackingOrderId] =
    useState<string | null>(null);

  const [activities, setActivities] = useState<ToolActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem("twiggy_chat_history", JSON.stringify(messages));
    } catch (error) {
      console.warn("Could not save chat history:", error);
    }
  }, [messages]);

  const { refreshCart } = useCart();

  const handleSend = async (content: string) => {
    if (!content.trim() || loading || placingOrder) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: content.trim(),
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
        })),
        (activity) => {
          setActivities((previous) => [
            ...previous,
            activity,
          ]);
        },
        (preview) => {
          setOrderPreview(preview);
        }
      );

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: response.reply,
          timestamp: new Date(),
        },
      ]);

      await refreshCart().catch((error) => {
        console.error("Cart refresh error:", error);
      });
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

  const processedPromptId = useRef<number | null>(null);

  useEffect(() => {
    if (!initialPrompt || processedPromptId.current === initialPrompt.id) return;
    processedPromptId.current = initialPrompt.id;
    void handleSend(initialPrompt.text);
    onInitialPromptConsumed?.();
  }, [initialPrompt, onInitialPromptConsumed]);

  const handleConfirmOrder = async (
    extraConfirmation: boolean
  ) => {
    if (!orderPreview || placingOrder || loading) return;

    setPlacingOrder(true);

    try {
      const result = await placeOrder(
        orderPreview.confirmationId,
        extraConfirmation
      );

      const newOrderId = result.order?.id ?? result.id;

      if (newOrderId) {
        setTrackingOrderId(String(newOrderId));
      }

      setOrderPreview(null);

      await refreshCart().catch((error) => {
        console.error("Cart refresh error:", error);
      });

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: newOrderId
            ? `Your order has been placed successfully! Your order ID is ${newOrderId}.`
            : "Your order has been placed successfully!",
          timestamp: new Date(),
        },
      ]);
    } catch (error) {
      console.error("Order placement failed:", error);

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            "I couldn't place your order. Your confirmation may have expired or the order may no longer be valid. Please request a fresh order preview.",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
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

        {orderPreview && (
          <OrderPreview
            key={orderPreview.confirmationId}
            preview={orderPreview}
            onConfirm={handleConfirmOrder}
            onCancel={() => {
              if (!placingOrder) {
                setOrderPreview(null);
              }
            }}
          />
        )}

        <OrderLookup
          onTrack={(orderId) => setTrackingOrderId(orderId)}
        />

        {trackingOrderId && (
          <OrderTracking orderId={trackingOrderId} />
        )}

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
                  <CheckCircle2
                    size={14}
                    className="text-green-600"
                  />
                ) : (
                  <LoaderCircle
                    size={14}
                    className="animate-spin"
                  />
                )}

                <span>
                  {formatToolName(activity.tool)}
                  {" — "}
                  {activity.status}
                </span>
              </div>
            ))}
          </div>
        )}

        {(loading || placingOrder) && (
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <LoaderCircle size={16} className="animate-spin" />
            {placingOrder
              ? "Placing your order..."
              : "Twiggy Genie is thinking..."}
          </div>
        )}
      </div>

      <ChatInput
        onSend={handleSend}
        disabled={loading || placingOrder}
      />
    </div>
  );
}

export default ChatWindow;

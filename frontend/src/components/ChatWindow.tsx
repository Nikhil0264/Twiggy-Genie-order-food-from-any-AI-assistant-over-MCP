import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CircleHelp,
  LoaderCircle,
  RotateCcw,
  Sparkles,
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

function readOrderId(value: unknown): string | null {
  if (typeof value !== "object" || value === null) return null;
  const result = value as Record<string, unknown>;
  if (typeof result.id === "string") return result.id;
  if (typeof result.order === "object" && result.order !== null) {
    const order = result.order as Record<string, unknown>;
    if (typeof order.id === "string") return order.id;
  }
  return null;
}

type Props = {
  initialPrompt?: { id: number; text: string } | null;
  onInitialPromptConsumed?: () => void;
};

export default function ChatWindow({
  initialPrompt = null,
  onInitialPromptConsumed,
}: Props) {
  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = localStorage.getItem("twiggy_chat_history");
      if (saved) {
        const parsed = JSON.parse(saved) as Array<
          Omit<Message, "timestamp"> & { timestamp: string | Date }
        >;
        if (Array.isArray(parsed)) {
          const restored = parsed
            .filter((message) =>
              message &&
              typeof message.id === "string" &&
              (message.role === "user" || message.role === "assistant") &&
              typeof message.content === "string"
            )
            .map((message) => ({ ...message, timestamp: new Date(message.timestamp) }));

          if (restored.length > 0) return restored;
        }
      }
    } catch (error) {
      console.warn("Could not restore chat history:", error);
    }

    return [{
      id: "welcome",
      role: "assistant",
      content: "Hi, I’m Genie. Tell me what you’re craving, and I’ll help you find an option that fits your preferences.",
      timestamp: new Date(),
    }];
  });

  const [orderPreview, setOrderPreview] = useState<OrderPreviewData | null>(null);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);
  const [activities, setActivities] = useState<ToolActivity[]>([]);
  const [loading, setLoading] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [requestError, setRequestError] = useState("");
  const [failedMessage, setFailedMessage] = useState("");
  const { refreshCart } = useCart();

  useEffect(() => {
    try {
      localStorage.setItem("twiggy_chat_history", JSON.stringify(messages));
    } catch (error) {
      console.warn("Could not save chat history:", error);
    }
  }, [messages]);

  const handleSend = useCallback(async (content: string, retry = false) => {
    const text = content.trim();
    if (!text || loading || placingOrder) return;

    const transcript = retry
      ? messages
      : [
          ...messages,
          {
            id: crypto.randomUUID(),
            role: "user" as const,
            content: text,
            timestamp: new Date(),
          },
        ];

    if (!retry) setMessages(transcript);
    setActivities([]);
    setRequestError("");
    setFailedMessage("");
    setLoading(true);

    try {
      const response = await sendChatMessage(
        transcript.map((message) => ({
          role: message.role,
          content: message.content,
        })),
        (activity) => setActivities((previous) => [...previous, activity]),
        (preview) => setOrderPreview(preview)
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
      setRequestError("Genie couldn’t complete that request. Check your connection and try again.");
      setFailedMessage(text);
    } finally {
      setLoading(false);
    }
  }, [loading, messages, placingOrder, refreshCart]);

  const processedPromptId = useRef<number | null>(null);
  useEffect(() => {
    if (!initialPrompt || processedPromptId.current === initialPrompt.id) return;
    processedPromptId.current = initialPrompt.id;
    void handleSend(initialPrompt.text);
    onInitialPromptConsumed?.();
  }, [initialPrompt, handleSend, onInitialPromptConsumed]);

  const handleConfirmOrder = async (extraConfirmation: boolean) => {
    if (!orderPreview || placingOrder || loading) return;

    setPlacingOrder(true);
    setRequestError("");
    try {
      const result = await placeOrder(
        orderPreview.confirmationId,
        extraConfirmation
      );
      const orderId = readOrderId(result);

      if (orderId) setTrackingOrderId(orderId);
      setOrderPreview(null);

      await refreshCart().catch((error) => {
        console.error("Cart refresh error:", error);
      });

      setMessages((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: orderId
            ? `Your order has been placed. Keep this order ID for tracking: ${orderId}`
            : "Your order has been placed successfully.",
          timestamp: new Date(),
        },
      ]);
    } catch (error) {
      console.error("Order placement failed:", error);
      setRequestError("The order wasn’t placed. The preview may have expired or the cart may have changed. Ask Genie for a fresh preview before confirming.");
    } finally {
      setPlacingOrder(false);
    }
  };

  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, activities, loading, placingOrder, orderPreview, requestError]);

  return (
    <section className="chat-layout" aria-label="Chat with Genie">
      <div className="chat-scroll" ref={scrollRef}>
        <div className="chat-feed" role="log" aria-live="polite" aria-relevant="additions text">
          <div className="chat-context-line">
            <span><Sparkles size={15} aria-hidden="true" /> Genie assistant</span>
            <span>Food choices, made personal</span>
          </div>

          {messages.map((message) => (
            <article
              key={message.id}
              className={`chat-message chat-message--${message.role}`}
            >
              {message.role === "assistant" && (
                <span className="chat-avatar" aria-hidden="true"><Sparkles size={16} /></span>
              )}
              <div className="chat-message__content">
                <div className="chat-bubble">{message.content}</div>
              </div>
            </article>
          ))}

          {activities.length > 0 && (
            <section className="tool-trace" aria-label="Genie tool activity">
              <div className="tool-trace__heading"><Wrench size={15} /> <span>Working with Twiggy</span></div>
              <ol>
                {activities.map((activity, index) => (
                  <li key={`${activity.tool}-${index}`}>
                    <span className={`tool-trace__status${activity.status === "completed" ? " is-complete" : ""}`}>
                      {activity.status === "completed" ? <Check size={13} /> : <LoaderCircle size={13} className="spin" />}
                    </span>
                    <span>{formatToolName(activity.tool)}</span>
                    <span className="tool-trace__state">{activity.status === "completed" ? "Done" : "In progress"}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {(loading || placingOrder) && (
            <div className="assistant-thinking" role="status">
              <span className="chat-avatar" aria-hidden="true"><Sparkles size={16} /></span>
              <div className="thinking-card">
                <span className="thinking-dots" aria-hidden="true"><i /><i /><i /></span>
                <span>{placingOrder ? "Placing your confirmed order" : "Genie is checking your options"}</span>
              </div>
            </div>
          )}

          {requestError && (
            <div className="chat-error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <div><p>{requestError}</p>
                {failedMessage && (
                  <button type="button" className="chat-retry" onClick={() => void handleSend(failedMessage, true)} disabled={loading}>
                    <RotateCcw size={14} /> Try again
                  </button>
                )}
              </div>
            </div>
          )}

          {orderPreview && (
            <OrderPreview
              key={orderPreview.confirmationId}
              preview={orderPreview}
              onConfirm={handleConfirmOrder}
              onCancel={() => {
                if (!placingOrder) setOrderPreview(null);
              }}
            />
          )}

          <OrderLookup onTrack={setTrackingOrderId} />

          {trackingOrderId && <OrderTracking orderId={trackingOrderId} />}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="chat-composer-area">
        <ChatInput onSend={(content) => void handleSend(content)} disabled={loading || placingOrder} />
        <p className="chat-safety-note"><CircleHelp size={13} aria-hidden="true" /> You’ll review the order before it’s placed.</p>
      </div>
    </section>
  );
}

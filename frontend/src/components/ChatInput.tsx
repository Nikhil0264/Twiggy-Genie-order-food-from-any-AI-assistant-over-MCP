
import { useState } from "react";
import { Send } from "lucide-react";

type ChatInputProps = {
  onSend: (message: string) => void;
  disabled?: boolean;
};

export default function ChatInput({
  onSend,
  disabled = false,
}: ChatInputProps) {
  const [message, setMessage] = useState("");

  function handleSend() {
    const trimmed = message.trim();

    if (!trimmed || disabled) return;

    onSend(trimmed);
    setMessage("");
  }

  return (
    <div className="border-t bg-white p-4">
      <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-2xl border bg-slate-50 p-3">
        <input
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend();
          }}
          disabled={disabled}
          placeholder="Ask Twiggy Genie what you'd like to eat..."
          className="flex-1 bg-transparent text-sm outline-none"
        />

        <button
          onClick={handleSend}
          disabled={!message.trim() || disabled}
          className="rounded-xl bg-orange-500 p-3 text-white hover:bg-orange-600 disabled:opacity-40"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}

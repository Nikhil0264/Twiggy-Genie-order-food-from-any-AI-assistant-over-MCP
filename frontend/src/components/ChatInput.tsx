import { useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { ArrowUp, LoaderCircle } from "lucide-react";

type Props = {
  onSend: (message: string) => void;
  disabled?: boolean;
};

export default function ChatInput({ onSend, disabled = false }: Props) {
  const [message, setMessage] = useState("");

  function sendMessage(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const text = message.trim();
    if (!text || disabled) return;
    onSend(text);
    setMessage("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  }

  return (
    <div className="chat-composer-wrap">
      <form className="chat-composer" onSubmit={sendMessage}>
        <label className="sr-only" htmlFor="genie-message">Message Genie</label>
        <textarea
          id="genie-message"
          rows={1}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder="Tell Genie what you’re craving…"
          aria-describedby="composer-hint"
        />
        <button
          type="submit"
          className="composer-send"
          disabled={!message.trim() || disabled}
          aria-label="Send message"
        >
          {disabled ? <LoaderCircle size={19} className="spin" /> : <ArrowUp size={20} />}
        </button>
      </form>
      <p className="composer-hint" id="composer-hint">
        {disabled ? "Genie is working on your request…" : "Enter to send · Shift + Enter for a new line"}
      </p>
    </div>
  );
}

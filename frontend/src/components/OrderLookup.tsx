import { useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Search } from "lucide-react";

type Props = { onTrack: (orderId: string) => void };

export default function OrderLookup({ onTrack }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = orderId.trim();
    if (!value) return;

    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidPattern.test(value)) {
      setError("Enter the complete order ID shown after checkout.");
      return;
    }

    setError("");
    onTrack(value);
    setOrderId("");
    setExpanded(false);
  }

  return (
    <section className="order-lookup">
      <button
        type="button"
        className="order-lookup__toggle"
        onClick={() => setExpanded((current) => !current)}
        aria-expanded={expanded}
        aria-controls="order-lookup-form"
      >
        <Search size={16} aria-hidden="true" />
        <span>{expanded ? "Close order lookup" : "Have an order ID? Track it"}</span>
        <ArrowRight size={15} aria-hidden="true" />
      </button>

      {expanded && (
        <form className="order-lookup__form" id="order-lookup-form" onSubmit={handleSubmit}>
          <label htmlFor="existing-order-id">Order ID</label>
          <div className="order-lookup__controls">
            <input
              id="existing-order-id"
              type="text"
              value={orderId}
              onChange={(event) => {
                setOrderId(event.target.value);
                setError("");
              }}
              placeholder="Paste your order ID"
              autoComplete="off"
              className="field-control"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "order-lookup-error" : undefined}
            />
            <button type="submit" className="button button--secondary" disabled={!orderId.trim()}>
              <Search size={16} /> Track
            </button>
          </div>
          {error && <p className="field-error" id="order-lookup-error" role="alert">{error}</p>}
        </form>
      )}
    </section>
  );
}

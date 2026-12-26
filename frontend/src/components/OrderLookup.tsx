import { useState } from "react";
import type { FormEvent } from "react";
import { Search } from "lucide-react";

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
      setError("Enter the complete order ID shown after a successful checkout.");
      return;
    }
    setError("");
    onTrack(value);
    setOrderId("");
    setExpanded(false);
  }

  return (
    <section className="mb-2">
      <button type="button" onClick={() => setExpanded((value) => !value)} className="text-sm font-medium text-orange-700 underline-offset-4 hover:underline" aria-expanded={expanded}>
        {expanded ? "Close order lookup" : "Track an existing order"}
      </button>
      {expanded && (
        <form onSubmit={handleSubmit} className="mt-3 flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row">
          <label className="sr-only" htmlFor="existing-order-id">Existing order ID</label>
          <input id="existing-order-id" type="text" value={orderId} onChange={(event) => { setOrderId(event.target.value); setError(""); }} placeholder="Enter an order ID you received after checkout" autoComplete="off" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500" />
          <button type="submit" disabled={!orderId.trim()} className="flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50">
            <Search size={16} /> Track Order
          </button>
          {error && <p className="text-sm text-red-600 sm:self-center">{error}</p>}
        </form>
      )}
    </section>
  );
}

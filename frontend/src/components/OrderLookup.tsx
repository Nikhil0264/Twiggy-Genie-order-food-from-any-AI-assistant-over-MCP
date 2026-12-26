import { useState } from "react";
import { Search } from "lucide-react";

type Props = {
  onTrack: (orderId: string) => void;
};

function OrderLookup({ onTrack }: Props) {
  const [orderId, setOrderId] = useState("");

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedId = orderId.trim();

    if (!trimmedId) return;

    onTrack(trimmedId);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row"
    >
      <input
        type="text"
        value={orderId}
        onChange={(event) => setOrderId(event.target.value)}
        placeholder="Enter your Order ID"
        className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-orange-500"
      />

      <button
        type="submit"
        disabled={!orderId.trim()}
        className="flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Search size={16} />
        Track Order
      </button>
    </form>
  );
}

export default OrderLookup;
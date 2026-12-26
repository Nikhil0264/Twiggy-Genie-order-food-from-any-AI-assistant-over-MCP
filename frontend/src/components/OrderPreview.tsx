
import { useState } from "react";
import { CheckCircle2, LoaderCircle, ShieldAlert } from "lucide-react";

type OrderPreviewData = {
  confirmationId: string;
  restaurant: string;
  items: {
    name: string;
    quantity: number;
    unitPrice: number;
  }[];
  total: number;
  budget: number;
};

type Props = {
  preview: OrderPreviewData;
  onConfirm: (extraConfirmation: boolean) => Promise<void>;
  onCancel: () => void;
};

function OrderPreview({ preview, onConfirm, onCancel }: Props) {
  const [loading, setLoading] = useState(false);
  const [extraConfirmed, setExtraConfirmed] = useState(false);

  const requiresExtraConfirmation = preview.total > 2000;

  const handleConfirm = async () => {
    if (requiresExtraConfirmation && !extraConfirmed) return;

    try {
      setLoading(true);
      await onConfirm(
  requiresExtraConfirmation && extraConfirmed
);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md space-y-4 rounded-2xl border border-orange-200 bg-white p-5 shadow-sm">
      <div>
        <h3 className="text-lg font-bold text-slate-900">
          Review your order
        </h3>
        <p className="text-sm text-slate-500">
          {preview.restaurant}
        </p>
      </div>

      <div className="space-y-3">
        {preview.items.map((item, index) => (
          <div
            key={`${item.name}-${index}`}
            className="flex justify-between gap-3 text-sm"
          >
            <span className="text-slate-700">
              {item.name} × {item.quantity}
            </span>

            <span className="font-medium text-slate-900">
              ₹{(item.unitPrice * item.quantity).toFixed(2)}
            </span>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-200 pt-3">
        <div className="flex justify-between font-bold">
          <span>Total</span>
          <span>₹{preview.total.toFixed(2)}</span>
        </div>

        <p className="mt-1 text-xs text-slate-500">
          Your budget: ₹{preview.budget.toFixed(2)}
        </p>
      </div>

      {requiresExtraConfirmation && (
        <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-3">
          <div className="flex items-center gap-2 text-amber-800">
            <ShieldAlert size={18} />
            <span className="font-semibold">
              Additional confirmation required
            </span>
          </div>

          <p className="text-sm text-amber-800">
            Your order exceeds ₹2,000. Please explicitly confirm
            that you want to proceed with this higher-value order.
          </p>

          <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-800">
            <input
              type="checkbox"
              checked={extraConfirmed}
              onChange={(event) =>
                setExtraConfirmed(event.target.checked)
              }
              disabled={loading}
              className="mt-1"
            />
            I explicitly approve this order above ₹2,000.
          </label>
        </div>
      )}

      <div className="flex gap-3">
        <button
          onClick={onCancel}
          disabled={loading}
          className="flex-1 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          onClick={handleConfirm}
          disabled={
            loading ||
            (requiresExtraConfirmation && !extraConfirmed)
          }
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <LoaderCircle size={16} className="animate-spin" />
          ) : (
            <CheckCircle2 size={16} />
          )}
          {loading ? "Placing..." : "Confirm order"}
        </button>
      </div>
    </div>
  );
}

export default OrderPreview;

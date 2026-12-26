
import { useState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  ShieldAlert,
  MapPin,
  Bike,
  Clock,
} from "lucide-react";

import type { OrderPreviewData } from "../services/chat";

type Props = {
  preview: OrderPreviewData;
  onConfirm: (extraConfirmation: boolean) => Promise<void>;
  onCancel: () => void;
};

function OrderPreview({ preview, onConfirm, onCancel }: Props) {
  const [loading, setLoading] = useState(false);
  const [extraConfirmed, setExtraConfirmed] = useState(false);

  const requiresExtraConfirmation = preview.total > 2000;

  const hasDeliveryAddress = Boolean(
    preview.deliveryAddress?.trim()
  );

  const hasValidItems =
    Array.isArray(preview.items) &&
    preview.items.length > 0 &&
    preview.items.every(
      (item) =>
        item.name?.trim() &&
        Number.isFinite(item.quantity) &&
        item.quantity > 0 &&
        Number.isFinite(item.unitPrice) &&
        item.unitPrice >= 0
    );

  const hasValidTotal =
    Number.isFinite(preview.total) && preview.total >= 0;

  const canConfirm =
    Boolean(preview.confirmationId?.trim()) &&
    hasDeliveryAddress &&
    hasValidItems &&
    hasValidTotal &&
    (!requiresExtraConfirmation || extraConfirmed);

  const handleConfirm = async () => {
    if (loading || !canConfirm) return;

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

      <div className="rounded-xl border border-slate-200 p-3">
        <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
          <MapPin size={17} className="text-orange-500" />
          Delivery Address
        </div>

        {hasDeliveryAddress ? (
          <p className="text-sm text-slate-600">
            {preview.deliveryAddress}
          </p>
        ) : (
          <p className="text-sm text-red-600">
            Delivery address is missing. Please update your profile
            before placing this order.
          </p>
        )}
      </div>

      <div className="rounded-xl border border-orange-200 bg-orange-50 p-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-orange-800">
          <Bike size={19} />
          Estimated Delivery Time
        </div>

        {preview.estimatedDeliveryMinutes != null &&
        Number.isFinite(preview.estimatedDeliveryMinutes) ? (
          <p className="mt-2 text-2xl font-bold text-orange-700">
            {preview.estimatedDeliveryMinutes} minutes
          </p>
        ) : (
          <p className="mt-2 text-sm text-slate-600">
            ETA unavailable. Delivery coordinates may be missing.
          </p>
        )}

        <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
          <Clock size={13} />
          Approximate estimate; actual delivery time may vary.
        </p>
      </div>

      <div className="space-y-3">
        <h4 className="text-sm font-semibold text-slate-800">
          Order Items
        </h4>

        {hasValidItems ? (
          preview.items.map((item, index) => (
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
          ))
        ) : (
          <p className="text-sm text-red-600">
            No valid order items are available. Please request a
            fresh order preview.
          </p>
        )}
      </div>

      <div className="border-t border-slate-200 pt-3">
        <div className="flex justify-between font-bold">
          <span>Total</span>
          <span>
            {hasValidTotal
              ? `₹${preview.total.toFixed(2)}`
              : "Invalid total"}
          </span>
        </div>

        <p className="mt-1 text-xs text-slate-500">
          Your budget: ₹
          {Number.isFinite(preview.budget)
            ? preview.budget.toFixed(2)
            : "Unavailable"}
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
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="flex-1 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>

        <button
          type="button"
          onClick={handleConfirm}
          disabled={loading || !canConfirm}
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

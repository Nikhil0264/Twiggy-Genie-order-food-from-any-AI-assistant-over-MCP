import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  MapPin,
  ReceiptText,
} from "lucide-react";

import type { OrderPreviewData } from "../services/chat";
import { formatCurrency } from "../utils/format";

type Props = {
  preview: OrderPreviewData;
  onConfirm: (extraConfirmation: boolean) => Promise<void>;
  onCancel: () => void;
};

export default function OrderPreview({ preview, onConfirm, onCancel }: Props) {
  const [loading, setLoading] = useState(false);
  const [extraConfirmed, setExtraConfirmed] = useState(false);

  const requiresExtraConfirmation = preview.total > 2000;
  const hasAddress = Boolean(preview.deliveryAddress?.trim());
  const hasItems = Array.isArray(preview.items) && preview.items.length > 0 &&
    preview.items.every((item) =>
      Boolean(item.name?.trim()) &&
      Number.isInteger(item.quantity) && item.quantity > 0 &&
      Number.isFinite(item.unitPrice) && item.unitPrice >= 0
    );
  const hasTotal = Number.isFinite(preview.total) && preview.total >= 0;
  const canConfirm = Boolean(preview.confirmationId?.trim()) && hasAddress && hasItems && hasTotal &&
    (!requiresExtraConfirmation || extraConfirmed);

  const confirmOrder = async () => {
    if (!canConfirm || loading) return;
    setLoading(true);
    try {
      await onConfirm(requiresExtraConfirmation && extraConfirmed);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="order-preview" aria-labelledby="order-preview-title">
      <div className="order-preview__heading">
        <span className="order-preview__icon"><ReceiptText size={20} /></span>
        <div>
          <p className="section-eyebrow">One last look</p>
          <h2 id="order-preview-title">Review your order</h2>
          <p>{preview.restaurant}</p>
        </div>
      </div>

      <div className="order-preview__details">
        <div className="order-preview__detail">
          <MapPin size={17} aria-hidden="true" />
          <div><span>Delivering to</span><strong>{hasAddress ? preview.deliveryAddress : "Address unavailable"}</strong></div>
        </div>
        <div className="order-preview__detail">
          <Clock3 size={17} aria-hidden="true" />
          <div>
            <span>Estimated delivery</span>
            <strong>{preview.estimatedDeliveryMinutes != null && Number.isFinite(preview.estimatedDeliveryMinutes)
              ? `${preview.estimatedDeliveryMinutes} min`
              : "Estimate unavailable"}</strong>
          </div>
        </div>
      </div>

      <div className="order-preview__items">
        <h3>Items</h3>
        {hasItems ? preview.items.map((item, index) => (
          <div className="order-preview__item" key={`${item.name}-${index}`}>
            <span><strong>{item.name}</strong><small>Qty {item.quantity} · {formatCurrency(item.unitPrice)} each</small></span>
            <span className="order-preview__item-total">{formatCurrency(item.unitPrice * item.quantity)}</span>
          </div>
        )) : (
          <div className="notice notice--error">The preview has no valid items. Ask Genie to create a fresh preview.</div>
        )}
      </div>

      <div className="order-preview__total">
        <span>Order total</span>
        <strong>{hasTotal ? formatCurrency(preview.total) : "Unavailable"}</strong>
      </div>
      <p className="order-preview__budget">Your budget: {formatCurrency(preview.budget)}</p>

      {requiresExtraConfirmation && (
        <div className="order-confirmation-warning">
          <div><AlertTriangle size={18} /><strong>Additional confirmation required</strong></div>
          <p>This order is above INR 2,000. Confirm below if you want to continue.</p>
          <label>
            <input
              type="checkbox"
              checked={extraConfirmed}
              onChange={(event) => setExtraConfirmed(event.target.checked)}
              disabled={loading}
            />
            I explicitly approve this amount.
          </label>
        </div>
      )}

      {(!hasAddress || !hasItems || !hasTotal || !preview.confirmationId?.trim()) && (
        <div className="notice notice--error" role="alert">
          This preview is incomplete. Request a fresh order preview before confirming.
        </div>
      )}

      <p className="order-preview__assurance">Nothing is placed until you confirm.</p>
      <div className="order-preview__actions">
        <button type="button" className="button button--secondary" onClick={onCancel} disabled={loading}>
          Keep browsing
        </button>
        <button type="button" className="button button--primary" onClick={() => void confirmOrder()} disabled={!canConfirm || loading}>
          {loading ? <LoaderCircle size={17} className="spin" /> : <CheckCircle2 size={17} />}
          {loading ? "Placing order…" : "Confirm and place order"}
        </button>
      </div>
    </section>
  );
}

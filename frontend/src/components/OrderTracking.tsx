import { useCallback, useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  MapPin,
  PackageCheck,
  RefreshCw,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";

import { cancelOrder, trackOrder } from "../services/orders";
import { formatCurrency, formatDateTime, getErrorMessage } from "../utils/format";

type OrderStatus = "PLACED" | "ACCEPTED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELLED";

type OrderData = {
  id: string;
  status: OrderStatus | string;
  total: number;
  deliveryAddress: string | null;
  estimatedDeliveryMinutes: number | null;
  items: Array<{ name: string; quantity: number; price: number }>;
  placedAt: string;
  lastUpdated: string;
};

type Props = { orderId: string };

const orderSteps: Array<{ status: OrderStatus; label: string; detail: string }> = [
  { status: "PLACED", label: "Order placed", detail: "Your request is in." },
  { status: "ACCEPTED", label: "Accepted", detail: "The restaurant accepted the order." },
  { status: "PREPARING", label: "Preparing", detail: "Your food is being prepared." },
  { status: "OUT_FOR_DELIVERY", label: "On the way", detail: "The order is out for delivery." },
  { status: "DELIVERED", label: "Delivered", detail: "Order delivered." },
];

const statusLabels: Record<string, string> = {
  PLACED: "Order placed",
  ACCEPTED: "Accepted",
  PREPARING: "Preparing",
  OUT_FOR_DELIVERY: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

function statusLabel(status: string) {
  return statusLabels[status] ?? status.replaceAll("_", " ").toLowerCase();
}

function isOrderData(value: unknown): value is OrderData {
  if (typeof value !== "object" || value === null) return false;
  const order = value as Partial<OrderData>;
  return typeof order.id === "string" && typeof order.status === "string";
}

function TrackingSkeleton() {
  return (
    <div className="tracking-skeleton" aria-label="Loading order status">
      <div className="skeleton tracking-skeleton__title" />
      <div className="skeleton tracking-skeleton__line" />
      <div className="skeleton tracking-skeleton__progress" />
      <div className="skeleton tracking-skeleton__line tracking-skeleton__line--short" />
    </div>
  );
}

function OrderTrackingView({ orderId }: Props) {
  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const loadOrder = useCallback(async () => {
    const response = await trackOrder(orderId);
    if (!isOrderData(response?.order)) {
      throw new Error("Order details were not returned by the server.");
    }
    return response.order;
  }, [orderId]);

  useEffect(() => {
    let active = true;
    loadOrder()
      .then((value) => {
        if (active) setOrder(value);
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError, "We couldn’t retrieve this order."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [loadOrder]);

  const refreshOrder = async () => {
    if (loading || cancelling) return;
    setLoading(true);
    setError("");
    try {
      setOrder(await loadOrder());
    } catch (loadError) {
      setError(getErrorMessage(loadError, "We couldn’t refresh this order."));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!order || cancelling || !confirmCancel) return;
    setCancelling(true);
    setError("");
    try {
      await cancelOrder(orderId);
      setConfirmCancel(false);
      setLoading(true);
      setOrder(await loadOrder());
    } catch (cancelError) {
      setError(getErrorMessage(cancelError, "We couldn’t cancel this order."));
    } finally {
      setLoading(false);
      setCancelling(false);
    }
  };

  if (loading && !order) return <TrackingSkeleton />;

  const canCancel = order?.status === "PLACED" || order?.status === "ACCEPTED";
  const currentStep = order ? orderSteps.findIndex((step) => step.status === order.status) : -1;

  return (
    <section className="tracking-card" aria-labelledby="tracking-title">
      <div className="tracking-card__heading">
        <div className="tracking-card__title-wrap">
          <span className="tracking-card__icon"><PackageCheck size={19} /></span>
          <div><p className="section-eyebrow">Order status</p><h2 id="tracking-title">Track your order</h2></div>
        </div>
        <button type="button" className="icon-button" onClick={() => void refreshOrder()} disabled={loading || cancelling} aria-label="Refresh order status" title="Refresh status">
          <RefreshCw size={17} className={loading ? "spin" : ""} />
        </button>
      </div>

      <div className="tracking-card__meta">
        <span>Order ID</span>
        <code>{orderId}</code>
      </div>

      {error && (
        <div className="notice notice--error" role="alert">
          <span>{error}</span>
          <button type="button" className="button button--secondary" onClick={() => void refreshOrder()} disabled={loading}>Try again</button>
        </div>
      )}

      {!order ? (
        <div className="empty-state tracking-empty">
          <span className="empty-state__icon"><XCircle size={22} /></span>
          <h3>Order details unavailable</h3>
          <p>Check the order ID and try loading it again.</p>
          <button type="button" className="button button--secondary" onClick={() => void refreshOrder()} disabled={loading}>Reload order</button>
        </div>
      ) : (
        <>
          {order.status === "CANCELLED" ? (
            <div className="tracking-cancelled" role="status">
              <XCircle size={20} aria-hidden="true" />
              <div><strong>Order cancelled</strong><p>This order is no longer being prepared.</p></div>
            </div>
          ) : (
            <div className={`tracking-current-status${order.status === "DELIVERED" ? " is-delivered" : ""}`}>
              {order.status === "DELIVERED" ? <CheckCircle2 size={19} /> : <Clock3 size={19} />}
              <div><span>Current status</span><strong>{statusLabel(order.status)}</strong></div>
            </div>
          )}

          {currentStep >= 0 && (
            <ol className="order-timeline" aria-label="Order progress">
              {orderSteps.map((step, index) => {
                const complete = index < currentStep || order.status === "DELIVERED";
                const current = index === currentStep && order.status !== "DELIVERED";
                return (
                  <li className={`order-timeline__step${complete ? " is-complete" : ""}${current ? " is-current" : ""}`} key={step.status}>
                    <span className="order-timeline__marker" aria-hidden="true">
                      {complete ? <Check size={13} /> : index + 1}
                    </span>
                    <span className="order-timeline__copy">
                      <strong>{step.label}</strong>
                      <small>{step.detail}</small>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}

          {order.status !== "CANCELLED" && order.status !== "DELIVERED" && order.estimatedDeliveryMinutes != null && Number.isFinite(order.estimatedDeliveryMinutes) && (
            <div className="tracking-estimate">
              <Clock3 size={17} aria-hidden="true" />
              <span>Estimate at checkout: <strong>{order.estimatedDeliveryMinutes} min</strong></span>
            </div>
          )}

          <div className="tracking-detail-block">
            <h3><MapPin size={16} /> Delivery address</h3>
            <p>{order.deliveryAddress || "Address unavailable"}</p>
          </div>

          <div className="tracking-detail-block">
            <h3>Items in this order</h3>
            {order.items?.length ? (
              <ul className="tracking-items">
                {order.items.map((item, index) => (
                  <li key={`${item.name}-${index}`}>
                    <span><strong>{item.name}</strong><small>Qty {item.quantity} · {formatCurrency(item.price)} each</small></span>
                  </li>
                ))}
              </ul>
            ) : <p>No item details were returned for this order.</p>}
          </div>

          <div className="tracking-total"><span>Order total</span><strong>{formatCurrency(order.total)}</strong></div>

          <dl className="tracking-timestamps">
            <div><dt>Placed</dt><dd>{formatDateTime(order.placedAt)}</dd></div>
            <div><dt>Last updated</dt><dd>{formatDateTime(order.lastUpdated)}</dd></div>
          </dl>
          <p className="tracking-refresh-note">Refresh to check for the latest status.</p>

          {canCancel && (
            <button type="button" className="button button--danger tracking-cancel-button" onClick={() => setConfirmCancel(true)} disabled={loading || cancelling}>
              <X size={16} /> Cancel order
            </button>
          )}
        </>
      )}

      {confirmCancel && (
        <div className="confirm-overlay" role="presentation">
          <section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="cancel-dialog-title" aria-describedby="cancel-dialog-description">
            <span className="confirm-dialog__icon"><ShieldAlert size={21} /></span>
            <h3 id="cancel-dialog-title">Cancel this order?</h3>
            <p id="cancel-dialog-description">This will send a cancellation request to Twiggy.</p>
            <div className="confirm-dialog__actions">
              <button type="button" className="button button--secondary" onClick={() => setConfirmCancel(false)} disabled={cancelling}>Keep order</button>
              <button type="button" className="button button--danger" onClick={() => void handleCancel()} disabled={cancelling}>
                {cancelling ? <LoaderCircle size={16} className="spin" /> : <X size={16} />}
                {cancelling ? "Cancelling…" : "Confirm cancellation"}
              </button>
            </div>
          </section>
        </div>
      )}
    </section>
  );
}

export default function OrderTracking({ orderId }: Props) {
  return <OrderTrackingView key={orderId} orderId={orderId} />;
}

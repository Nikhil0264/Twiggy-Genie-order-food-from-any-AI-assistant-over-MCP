
import { useCallback, useEffect, useState } from "react";
import {
  Package,
  RefreshCw,
  XCircle,
  CheckCircle2,
  Clock,
  MapPin,
  Bike,
} from "lucide-react";

import {
  trackOrder,
  cancelOrder,
} from "../services/orders";

type OrderData = {
  id: string;
  status: string;
  total: number;
  deliveryAddress: string | null;
  estimatedDeliveryMinutes: number | null;
  items: {
    name: string;
    quantity: number;
    price: number;
  }[];
  placedAt: string;
  lastUpdated: string;
};

type Props = {
  orderId: string;
};

function formatStatus(status: string) {
  return status
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Unavailable";
  }

  return date.toLocaleString();
}

function OrderTrackingView({ orderId }: Props) {
  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!orderId?.trim()) {
      setError("A valid order ID is required.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await trackOrder(orderId);

      if (!response?.order) {
        throw new Error("Order details were not returned.");
      }

      setOrder(response.order as OrderData);
    } catch (err) {
      console.error("Order tracking error:", err);
      setError("Unable to retrieve order details. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  const handleCancel = async () => {
    if (!order || cancelling || loading) return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this order?"
    );

    if (!confirmed) return;

    try {
      setCancelling(true);
      setError("");

      await cancelOrder(orderId);
      await fetchOrder();
    } catch (err) {
      console.error("Order cancellation error:", err);
      setError("Unable to cancel this order. Please refresh and try again.");
    } finally {
      setCancelling(false);
    }
  };

  const canCancel =
    order?.status === "PLACED" ||
    order?.status === "ACCEPTED";

  const isTerminal =
    order?.status === "DELIVERED" ||
    order?.status === "CANCELLED";

  return (
    <div className="max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Package className="text-orange-500" size={20} />
          <h3 className="font-bold text-slate-900">
            Order Tracking
          </h3>
        </div>

        <button
          type="button"
          onClick={() => void fetchOrder()}
          disabled={loading || cancelling}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          title="Refresh order status"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
        </button>
      </div>

      <p className="break-all text-xs text-slate-500">
        Order ID: {orderId}
      </p>

      {loading && !order && (
        <p className="text-sm text-slate-500">
          Loading order details...
        </p>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      {!order && !loading && (
        <button
          type="button"
          onClick={() => void fetchOrder()}
          className="w-full rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
        >
          Try again
        </button>
      )}

      {order && (
        <>
          <div className="rounded-xl bg-orange-50 p-4">
            <div className="flex items-center gap-2 text-sm text-orange-700">
              {order.status === "DELIVERED" ? (
                <CheckCircle2 size={18} />
              ) : (
                <Clock size={18} />
              )}

              <span className="font-semibold">
                {formatStatus(order.status)}
              </span>
            </div>

            {isTerminal && (
              <p className="mt-2 text-sm text-slate-600">
                {order.status === "DELIVERED"
                  ? "Your order has been delivered. Enjoy your meal!"
                  : "This order has been cancelled."}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-orange-200 bg-orange-50 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-orange-800">
              <Bike size={19} />
              Estimated Delivery Time
            </div>

            {order.status === "DELIVERED" ? (
              <p className="mt-2 text-sm text-slate-700">
                Your order has been delivered!
              </p>
            ) : order.status === "CANCELLED" ? (
              <p className="mt-2 text-sm text-slate-700">
                This order was cancelled.
              </p>
            ) : order.estimatedDeliveryMinutes != null &&
              Number.isFinite(order.estimatedDeliveryMinutes) ? (
              <p className="mt-2 text-2xl font-bold text-orange-700">
                {order.estimatedDeliveryMinutes} minutes
              </p>
            ) : (
              <p className="mt-2 text-sm text-slate-600">
                ETA unavailable. Delivery coordinates may be missing.
              </p>
            )}

            <p className="mt-1 text-xs text-slate-500">
              Approximate estimate; actual delivery time may vary.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3">
            <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
              <MapPin size={17} className="text-orange-500" />
              Delivery Address
            </div>

            <p className="text-sm text-slate-600">
              {order.deliveryAddress || "No delivery address available."}
            </p>
          </div>

          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-800">
              Order Items
            </h4>

            {order.items?.length ? (
              order.items.map((item, index) => (
                <div
                  key={`${item.name}-${index}`}
                  className="flex justify-between gap-3 text-sm"
                >
                  <span className="text-slate-700">
                    {item.name} × {item.quantity}
                  </span>

                  <span className="font-medium">
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">
                No order items available.
              </p>
            )}
          </div>

          <div className="flex justify-between border-t border-slate-200 pt-3 font-bold">
            <span>Total</span>
            <span>₹{Number(order.total).toFixed(2)}</span>
          </div>

          <div className="space-y-1 text-xs text-slate-500">
            <p>Placed: {formatDate(order.placedAt)}</p>
            <p>Last updated: {formatDate(order.lastUpdated)}</p>
          </div>

          {canCancel && (
            <button
              type="button"
              onClick={handleCancel}
              disabled={cancelling || loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <XCircle size={17} />
              {cancelling ? "Cancelling..." : "Cancel order"}
            </button>
          )}
        </>
      )}
    </div>
  );
}

export default function OrderTracking({ orderId }: Props) {
  return <OrderTrackingView key={orderId} orderId={orderId} />;
}

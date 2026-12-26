
import { useEffect, useState } from "react";
import {
  Package,
  RefreshCw,
  XCircle,
  CheckCircle2,
  Clock,
} from "lucide-react";

import {
  trackOrder,
  cancelOrder,
} from "../services/orders";

type OrderData = {
  id: string;
  status: string;
  total: number;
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

function OrderTracking({ orderId }: Props) {
  const [order, setOrder] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await trackOrder(orderId);
      setOrder(response.order);
    } catch (err) {
      console.error("Order tracking error:", err);
      setError("Unable to retrieve order details.");
    } finally {
      setLoading(false);
    }
  };
    useEffect(() => {
    void fetchOrder();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);
  const handleCancel = async () => {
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
      setError("Unable to cancel this order.");
    } finally {
      setCancelling(false);
    }
  };

  const canCancel =
    order?.status === "PLACED" ||
    order?.status === "ACCEPTED";

  const statusLabel = order?.status
    ? order.status.replaceAll("_", " ")
    : "";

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
          onClick={fetchOrder}
          disabled={loading}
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

      {!order && (
        <button
          onClick={fetchOrder}
          disabled={loading}
          className="w-full rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600 disabled:opacity-50"
        >
          {loading ? "Loading..." : "Load order details"}
        </button>
      )}

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
          {error}
        </p>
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
                {statusLabel}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {order.items.map((item, index) => (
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
            ))}
          </div>

          <div className="flex justify-between border-t border-slate-200 pt-3 font-bold">
            <span>Total</span>
            <span>₹{Number(order.total).toFixed(2)}</span>
          </div>

          <p className="text-xs text-slate-500">
            Last updated:{" "}
            {new Date(order.lastUpdated).toLocaleString()}
          </p>

          {canCancel && (
            <button
              onClick={handleCancel}
              disabled={cancelling}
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

export default OrderTracking;

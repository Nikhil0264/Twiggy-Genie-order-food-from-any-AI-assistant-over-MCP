
import { useState } from "react";
import {
  ShoppingBag,
  Trash2,
  RefreshCw,
  LoaderCircle,
} from "lucide-react";

import { useCart } from "../context/CartContext";

function CartPanel() {
  const { items, loading, refreshCart, removeItem } = useCart();

  const [removingItems, setRemovingItems] = useState<string[]>([]);
  const [error, setError] = useState("");

  const subtotal = items.reduce((total, item) => {
    const price = Number(item.dish.price);
    const quantity = Number(item.quantity);

    if (
      !Number.isFinite(price) ||
      !Number.isFinite(quantity) ||
      price < 0 ||
      quantity <= 0
    ) {
      return total;
    }

    return total + price * quantity;
  }, 0);

  const handleRefresh = async () => {
    try {
      setError("");
      await refreshCart();
    } catch (err) {
      console.error("Cart refresh failed:", err);
      setError("Unable to refresh your cart.");
    }
  };

  const handleRemove = async (itemId: string) => {
    if (removingItems.includes(itemId)) return;

    try {
      setError("");
      setRemovingItems((previous) => [...previous, itemId]);

      await removeItem(itemId);
    } catch (err) {
      console.error("Cart item removal failed:", err);
      setError("Unable to remove this item. Please try again.");
    } finally {
      setRemovingItems((previous) =>
        previous.filter((id) => id !== itemId)
      );
    }
  };

  return (
    <aside className="hidden w-80 shrink-0 flex-col border-l border-slate-200 bg-white lg:flex">
      <div className="flex items-center justify-between border-b border-slate-200 p-5">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Your Cart
          </h2>

          <p className="text-sm text-slate-500">
            {items.length} different items
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={loading}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          title="Refresh cart"
        >
          <RefreshCw
            size={18}
            className={loading ? "animate-spin" : ""}
          />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {error && (
          <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {loading && items.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Loading cart...
          </p>
        ) : items.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <ShoppingBag
              size={42}
              className="mb-3 text-slate-300"
            />

            <h3 className="font-semibold text-slate-700">
              Your cart is empty
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Ask Genie to find something delicious!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => {
              const price = Number(item.dish.price);
              const isRemoving = removingItems.includes(item.id);

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 p-3"
                >
                  <div className="flex justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-slate-800">
                        {item.dish.name}
                      </h3>

                      <p className="mt-1 text-xs text-slate-500">
                        {item.dish.restaurant?.name ?? "Restaurant"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleRemove(item.id)}
                      disabled={isRemoving}
                      className="h-fit rounded-lg p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                      title="Remove item"
                    >
                      {isRemoving ? (
                        <LoaderCircle
                          size={16}
                          className="animate-spin"
                        />
                      ) : (
                        <Trash2 size={16} />
                      )}
                    </button>
                  </div>

                  <div className="mt-3 flex justify-between text-sm">
                    <span className="text-slate-500">
                      ₹{price.toFixed(2)} × {item.quantity}
                    </span>

                    <span className="font-semibold text-slate-800">
                      ₹
                      {(price * item.quantity).toFixed(2)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="border-t border-slate-200 p-5">
        <div className="mb-3 flex justify-between">
          <span className="font-semibold text-slate-700">
            Subtotal
          </span>

          <span className="font-bold text-slate-900">
            ₹{subtotal.toFixed(2)}
          </span>
        </div>

        <p className="text-xs text-slate-500">
          Delivery fees and other charges are calculated during
          order preview.
        </p>
      </div>
    </aside>
  );
}

export default CartPanel;

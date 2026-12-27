import { useState } from "react";
import {
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";

import { useCart } from "../context/useCart";
import { formatCurrency, getErrorMessage } from "../utils/format";

type Props = {
  mobileOpen: boolean;
  onClose: () => void;
  onBrowse: () => void;
  onReview: () => void;
};

export default function CartPanel({ mobileOpen, onClose, onBrowse, onReview }: Props) {
  const { items, total, loading, refreshCart, removeItem, updateQuantity } = useCart();
  const [busyItem, setBusyItem] = useState<string | null>(null);
  const [error, setError] = useState("");

  const handleRefresh = async () => {
    setError("");
    try {
      await refreshCart();
    } catch (refreshError) {
      setError(getErrorMessage(refreshError, "We couldn’t refresh your cart."));
    }
  };

  const handleRemove = async (itemId: string) => {
    if (busyItem) return;
    setError("");
    setBusyItem(itemId);
    try {
      await removeItem(itemId);
    } catch (removeError) {
      setError(getErrorMessage(removeError, "We couldn’t remove this item. Try again."));
    } finally {
      setBusyItem(null);
    }
  };

  const handleQuantity = async (itemId: string, quantity: number) => {
    if (busyItem) return;
    setError("");
    setBusyItem(itemId);
    try {
      await updateQuantity(itemId, quantity);
    } catch (quantityError) {
      setError(getErrorMessage(quantityError, "We couldn’t update this quantity."));
    } finally {
      setBusyItem(null);
    }
  };

  const cartContents = (
    <>
      <div className="cart-heading">
        <div>
          <p className="section-eyebrow">Your selection</p>
          <h2>Your cart</h2>
          <p className="cart-heading__count">
            {items.length} {items.length === 1 ? "dish" : "dishes"}
          </p>
        </div>
        <div className="cart-heading__actions">
          <button
            type="button"
            className="icon-button"
            onClick={() => void handleRefresh()}
            disabled={loading}
            aria-label="Refresh cart"
            title="Refresh cart"
          >
            <RefreshCw size={17} className={loading ? "spin" : ""} />
          </button>
          <button
            type="button"
            className="icon-button cart-close"
            onClick={onClose}
            aria-label="Close cart"
          >
            <X size={19} />
          </button>
        </div>
      </div>

      {error && (
        <div className="notice notice--error cart-notice" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="cart-items">
        {loading && items.length === 0 ? (
          <div className="cart-loading" aria-label="Loading cart">
            <div className="skeleton cart-skeleton-line" />
            <div className="skeleton cart-skeleton-line cart-skeleton-line--short" />
            <div className="skeleton cart-skeleton-line" />
          </div>
        ) : items.length === 0 ? (
          <div className="empty-state cart-empty">
            <span className="empty-state__icon"><ShoppingBag size={23} /></span>
            <h3>Your cart is empty</h3>
            <p>When you find something you like, Genie will keep it here for you.</p>
            <button type="button" className="button button--secondary" onClick={onBrowse}>
              Browse restaurants
            </button>
          </div>
        ) : (
          <div className="cart-item-list">
            {items.map((item) => {
              const busy = busyItem === item.id;
              const price = Number(item.dish.price);

              return (
                <article className="cart-item" key={item.id}>
                  <div className="cart-item__top">
                    <div className="cart-item__identity">
                      <span className={`food-mark${item.dish.isVeg ? " food-mark--veg" : " food-mark--other"}`} aria-label={item.dish.isVeg ? "Vegetarian" : "Non-vegetarian"} />
                      <div className="cart-item__copy">
                        <h3>{item.dish.name}</h3>
                        {item.dish.restaurant?.name && <p>{item.dish.restaurant.name}</p>}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="cart-remove"
                      onClick={() => void handleRemove(item.id)}
                      disabled={Boolean(busyItem)}
                      aria-label={`Remove ${item.dish.name} from cart`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="cart-item__bottom">
                    <span className="cart-item__price">{formatCurrency(price)} <span>each</span></span>
                    <div className="quantity-control" aria-label={`Quantity: ${item.quantity}`}>
                      <button
                        type="button"
                        onClick={() => void handleQuantity(item.id, item.quantity - 1)}
                        disabled={Boolean(busyItem) || item.quantity <= 1}
                        aria-label={`Decrease ${item.dish.name} quantity`}
                      >
                        <Minus size={14} />
                      </button>
                      <span aria-live="polite">{busy ? "…" : item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => void handleQuantity(item.id, item.quantity + 1)}
                        disabled={Boolean(busyItem) || item.quantity >= 99}
                        aria-label={`Increase ${item.dish.name} quantity`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {items.length > 0 && (
        <div className="cart-summary">
          <div className="cart-summary__total">
            <span>Items subtotal</span>
            <strong>{total === null ? "Unavailable" : formatCurrency(total)}</strong>
          </div>
          <p>Final charges are shown in the order preview.</p>
          <button type="button" className="button button--primary cart-review-button" onClick={onReview}>
            Review order with Genie
          </button>
        </div>
      )}
    </>
  );

  return (
    <div className={`cart-shell${mobileOpen ? " is-open" : ""}`}>
      {mobileOpen && (
        <button
          className="cart-backdrop"
          type="button"
          onClick={onClose}
          aria-label="Close cart"
        />
      )}
      <aside
        className="cart-panel"
        aria-label="Your cart"
        role={mobileOpen ? "dialog" : "complementary"}
        aria-modal={mobileOpen || undefined}
      >
        {cartContents}
      </aside>
    </div>
  );
}

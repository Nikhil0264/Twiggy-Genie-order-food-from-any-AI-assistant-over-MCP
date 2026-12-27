
import {
  useCallback,
  useState,
  type ReactNode,
} from "react";

import {
  getCart,
  removeCartItem,
  updateCartItemQuantity,
  type CartItem,
} from "../services/cart";
import { CartContext } from "./cart-context";

export function CartProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    setLoading(true);

    try {
      const cart = await getCart();
      setItems(cart.items ?? []);
      setTotal(cart.total);
    } finally {
      setLoading(false);
    }
  }, []);

  const removeItem = useCallback(
    async (itemId: string) => {
      if (!itemId) {
        throw new Error("A valid cart item ID is required.");
      }

      await removeCartItem(itemId);
      await refreshCart();
    },
    [refreshCart]
  );

  const updateQuantity = useCallback(
    async (itemId: string, quantity: number) => {
      if (!itemId || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
        throw new Error("Choose a quantity between 1 and 99.");
      }

      await updateCartItemQuantity(itemId, quantity);
      await refreshCart();
    },
    [refreshCart]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        total,
        loading,
        refreshCart,
        removeItem,
        updateQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

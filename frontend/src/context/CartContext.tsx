
import {
  useCallback,
  useState,
  type ReactNode,
} from "react";

import {
  getCart,
  removeCartItem,
  type CartItem,
} from "../services/cart";
import { CartContext } from "./cart-context";

export function CartProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    setLoading(true);

    try {
      const cart = await getCart();
      setItems(cart.items ?? []);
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

  return (
    <CartContext.Provider
      value={{
        items,
        loading,
        refreshCart,
        removeItem,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

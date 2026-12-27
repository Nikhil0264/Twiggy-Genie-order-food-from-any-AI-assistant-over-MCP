import { createContext } from "react";
import type { CartItem } from "../services/cart";

export type CartContextValue = {
  items: CartItem[];
  total: number | null;
  loading: boolean;
  refreshCart: () => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
};

export const CartContext = createContext<CartContextValue | undefined>(undefined);

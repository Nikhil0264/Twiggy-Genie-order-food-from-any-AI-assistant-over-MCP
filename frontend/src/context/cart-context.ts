import { createContext } from "react";
import type { CartItem } from "../services/cart";

export type CartContextValue = {
  items: CartItem[];
  loading: boolean;
  refreshCart: () => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
};

export const CartContext = createContext<CartContextValue | undefined>(undefined);

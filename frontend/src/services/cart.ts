
import api from "./api";

export type CartItem = {
  id: string;
  quantity: number;
  dish: {
    id: string;
    name: string;
    price: number | string;
    isVeg: boolean;
    restaurant?: {
      name: string;
    };
  };
};

export type CartData = {
  id?: string;
  items: CartItem[];
};

export async function getCart(): Promise<CartData> {
  const response = await api.get("/cart");

  // Supports either { items: [...] } or { cart: { items: [...] } }
  const data = response.data.cart ?? response.data;

  return {
    id: data.id,
    items: data.items ?? [],
  };
}

export async function removeCartItem(itemId: string) {
  return api.delete(`/cart/item/${itemId}`);
}

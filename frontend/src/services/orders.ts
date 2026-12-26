
import api from "./api";

export async function placeOrder(
  confirmationId: string,
  extraConfirmation: boolean = false
) {
  const response = await api.post("/orders/place", {
    confirmationId,
    confirm: true,
    extraConfirmation,
  });

  return response.data;
}

export async function trackOrder(orderId: string) {
  const response = await api.get(
    `/orders/${encodeURIComponent(orderId)}/track`
  );

  return response.data;
}

export async function cancelOrder(orderId: string) {
  const response = await api.post(
    `/orders/${encodeURIComponent(orderId)}/cancel`
  );

  return response.data;
}

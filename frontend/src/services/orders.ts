
import api from "./api";

export async function placeOrder(
  confirmationId: string,
  extraConfirmation: boolean = false
) {
  if (!confirmationId?.trim()) {
    throw new Error("A valid order confirmation ID is required.");
  }

  const response = await api.post("/orders/place", {
    confirmationId,
    confirm: true,
    extraConfirmation,
  });

  if (!response.data) {
    throw new Error("The backend returned an invalid order response.");
  }

  return response.data;
}

export async function trackOrder(orderId: string) {
  if (!orderId?.trim()) {
    throw new Error("A valid order ID is required.");
  }

  const response = await api.get(
    `/orders/${encodeURIComponent(orderId)}/track`
  );

  return response.data;
}

export async function cancelOrder(orderId: string) {
  if (!orderId?.trim()) {
    throw new Error("A valid order ID is required.");
  }

  const response = await api.post(
    `/orders/${encodeURIComponent(orderId)}/cancel`
  );

  return response.data;
}

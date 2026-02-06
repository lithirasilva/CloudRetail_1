import { api } from "../services/api";

/**
 * POST /orders/orders - create order (JWT from interceptor)
 */
export async function createOrder(productId, quantity) {
  const { data } = await api.post("/orders/orders", {
    productId: Number(productId),
    quantity: Number(quantity) || 1,
  });
  return data;
}

/**
 * GET /orders/orders - list user orders
 */
export async function getOrders() {
  try {
    const { data } = await api.get("/orders/orders");
    return Array.isArray(data) ? data : (data?.items || data?.orders || []);
  } catch (err) {
    if (err.response?.status === 404) return [];
    throw err;
  }
}

/**
 * GET /orders/orders/:id - get order by id (for polling)
 */
export async function getOrderById(orderId) {
  const { data } = await api.get(`/orders/orders/${orderId}`);
  return data;
}

import { api } from "./api";

export async function createOrder(productId, quantity = 1) {
  try {
    console.log(`Creating order for product ${productId}, quantity ${quantity}`);
    const { data } = await api.post("/orders/orders", {
      productId: Number(productId),
      quantity: Number(quantity) || 1,
    });
    console.log("Order created:", data);
    return data;
  } catch (err) {
    console.error("createOrder error:", {
      productId,
      quantity,
      status: err.response?.status,
      message: err.response?.data?.message || err.message,
      data: err.response?.data
    });
    throw err;
  }
}

export async function getOrders() {
  try {
    console.log("Fetching orders from /orders/orders");
    const { data } = await api.get("/orders/orders");
    console.log("Orders API response:", data);
    return Array.isArray(data) ? data : data?.items ?? data?.orders ?? [];
  } catch (err) {
    console.error("getOrders error:", {
      status: err.response?.status,
      message: err.response?.data?.message || err.message,
      data: err.response?.data
    });
    if (err.response?.status === 404) return [];
    throw err;
  }
}

export async function getOrderById(orderId) {
  try {
    console.log(`Fetching order ${orderId} from /orders/orders/${orderId}`);
    const { data } = await api.get(`/orders/orders/${orderId}`);
    console.log("Order detail API response:", data);
    return data;
  } catch (err) {
    console.error("getOrderById error:", {
      orderId,
      status: err.response?.status,
      message: err.response?.data?.message || err.message
    });
    throw err;
  }
}

export async function getOrdersAdmin() {
  try {
    console.log("Fetching admin orders from /orders/orders/admin/all");
    const { data } = await api.get("/orders/orders/admin/all");
    console.log("Admin orders API response:", data);
    return Array.isArray(data) ? data : data?.items ?? data?.orders ?? [];
  } catch (err) {
    console.error("getOrdersAdmin error:", {
      status: err.response?.status,
      message: err.response?.data?.message || err.message,
      data: err.response?.data
    });
    // Return empty array instead of throwing so dashboard doesn't break
    if (err.response?.status === 403 || err.response?.status === 404) {
      return [];
    }
    throw err;
  }
}

export async function updateOrderStatus(orderId, status) {
  const { data } = await api.patch(`/orders/orders/${orderId}/status`, { status });
  return data;
}

export async function cancelOrder(orderId) {
  const { data } = await api.post(`/orders/orders/${orderId}/cancel`);
  return data;
}

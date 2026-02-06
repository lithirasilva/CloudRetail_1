import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import AdminRoute from "../components/AdminRoute";
import AdminLayout from "../components/AdminLayout";
import { getOrdersAdmin, updateOrderStatus } from "../services/orderService";
import { TableRowSkeleton } from "../components/LoadingSkeleton";
import { useToast } from "../hooks/useToast";
import { useAuth } from "../context/AuthContext";

const STATUS_OPTIONS = [
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "SHIPPED", label: "Shipped" },
  { value: "DELIVERED", label: "Delivered" },
  { value: "CANCELLED", label: "Cancelled" },
];

// Helper functions to extract data from orders regardless of format
const getOrderId = (order) => {
  if (!order) return null;
  return order.orderId || order.order_id || order.id || null;
};

const getProductName = (order) => {
  if (!order) return "—";
  if (order.product?.name) return order.product.name;
  if (order.productName) return order.productName;
  if (order.product_name) return order.product_name;
  return "—";
};

const getProductPrice = (order) => {
  if (!order) return null;
  let price = null;
  if (order.product?.price != null) price = order.product.price;
  else if (order.productPrice != null) price = order.productPrice;
  else if (order.product_price != null) price = order.product_price;
  return price != null ? parseFloat(price) : null;
};

const getCustomer = (order) => {
  if (!order) return "—";
  return order.user || order.username || order.customer || order.customerEmail || "—";
};

const getOrderTotal = (order) => {
  if (!order) return null;
  if (order.total != null) return parseFloat(order.total);
  const price = getProductPrice(order);
  const qty = order.quantity || 1;
  return price != null ? price * qty : null;
};

export default function OrderManagement() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [detailOrder, setDetailOrder] = useState(null);
  const { success, error } = useToast();
  const { isAuthenticated, isAdmin, loading: authLoading } = useAuth();

  const loadOrders = () => {
    setLoading(true);
    console.log("Loading admin orders...", { isAuthenticated, isAdmin });
    getOrdersAdmin()
      .then((data) => {
        console.log("Admin orders loaded:", data);
        // Log the first order's structure for debugging
        if (data && data.length > 0) {
          console.log("First admin order structure:", JSON.stringify(data[0], null, 2));
          console.log("Admin order keys:", Object.keys(data[0]));
        }
        setOrders(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        console.error("Failed to load admin orders:", err);
        console.error("Error details:", {
          status: err.response?.status,
          data: err.response?.data,
          message: err.message
        });
        setOrders([]);
        const msg = err.response?.data?.message || err.message || "Failed to load orders";
        error(msg);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authLoading && isAuthenticated && isAdmin) {
      loadOrders();
    }
  }, [authLoading, isAuthenticated, isAdmin]);

  const handleStatusChange = async (orderId, newStatus) => {
    if (!window.confirm(`Update order #${orderId} status to ${newStatus}?`)) return;
    setUpdatingId(orderId);
    try {
      await updateOrderStatus(orderId, newStatus);
      success("Order status updated");
      loadOrders();
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to update status";
      error(msg);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <AdminRoute>
      <AdminLayout>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-6"
        >
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Orders</h1>
            <p className="text-slate-500 text-sm">
              View all orders and update status
            </p>
          </div>

          <div className="bg-white rounded-2xl shadow-card overflow-hidden">
            {loading ? (
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Order ID
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Customer
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Status
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3].map((i) => (
                    <TableRowSkeleton key={i} cols={6} />
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Order ID
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Date
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Customer
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Status
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-600">
                      Total
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-600">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => {
                    const orderId = getOrderId(o);
                    const total = getOrderTotal(o);
                    const dateStr = o.createdAt || o.created_at 
                      ? new Date(o.createdAt || o.created_at).toLocaleDateString(undefined, { dateStyle: "short" }) 
                      : "—";
                    return (
                      <tr
                        key={orderId || Math.random()}
                        className="border-b border-slate-50 hover:bg-slate-50/50 transition"
                      >
                        <td className="px-4 py-3 font-medium text-slate-800">
                          #{orderId ? String(orderId).slice(-8) : "—"}
                        </td>
                        <td className="px-4 py-3 text-slate-600 text-sm">{dateStr}</td>
                        <td className="px-4 py-3 text-slate-600">{getCustomer(o)}</td>
                        <td className="px-4 py-3">
                          <select
                            value={o.status || "CONFIRMED"}
                            onChange={(e) =>
                              handleStatusChange(orderId, e.target.value)
                            }
                            disabled={updatingId === orderId}
                            className="text-sm border border-slate-200 rounded-lg px-2 py-1.5 bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 outline-none disabled:opacity-50"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          {updatingId === orderId && (
                            <span className="ml-2 text-xs text-slate-500">
                              Updating...
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {total != null ? `$${total.toFixed(2)}` : "—"}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setDetailOrder(o)}
                            className="text-sm text-primary-600 font-medium hover:underline"
                          >
                            View details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
            <AnimatePresence>
              {detailOrder && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
                  onClick={() => setDetailOrder(null)}
                >
                  <motion.div
                    initial={{ scale: 0.95 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0.95 }}
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-bold text-slate-800">Order #{getOrderId(detailOrder) ? String(getOrderId(detailOrder)).slice(-8) : "—"}</h3>
                      <button type="button" onClick={() => setDetailOrder(null)} className="p-2 hover:bg-slate-100 rounded-lg transition" aria-label="Close">
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                    <dl className="space-y-2 text-sm">
                      <div className="flex justify-between"><dt className="text-slate-500">Customer</dt><dd className="font-medium text-slate-800">{getCustomer(detailOrder)}</dd></div>
                      {(detailOrder.createdAt || detailOrder.created_at) && (
                        <div className="flex justify-between"><dt className="text-slate-500">Date</dt><dd className="font-medium text-slate-800">{new Date(detailOrder.createdAt || detailOrder.created_at).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</dd></div>
                      )}
                      <div className="flex justify-between"><dt className="text-slate-500">Product</dt><dd className="font-medium text-slate-800">{getProductName(detailOrder)}</dd></div>
                      <div className="flex justify-between"><dt className="text-slate-500">Quantity</dt><dd className="font-medium text-slate-800">{detailOrder.quantity || 1}</dd></div>
                      <div className="flex justify-between"><dt className="text-slate-500">Unit price</dt><dd className="font-medium text-slate-800">{getProductPrice(detailOrder) != null ? `$${getProductPrice(detailOrder).toFixed(2)}` : "—"}</dd></div>
                      <div className="flex justify-between"><dt className="text-slate-500">Total</dt><dd className="font-bold text-slate-800">{getOrderTotal(detailOrder) != null ? `$${getOrderTotal(detailOrder).toFixed(2)}` : "—"}</dd></div>
                      <div className="flex justify-between pt-2 border-t border-slate-100"><dt className="text-slate-500">Status</dt><dd className="font-medium text-slate-800">{detailOrder.status || "CONFIRMED"}</dd></div>
                    </dl>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
            {!loading && orders.length === 0 && (
              <div className="py-16 text-center">
                <p className="text-slate-500 font-medium">No orders yet</p>
                <p className="text-slate-400 text-sm mt-1">Orders will appear here when customers place them.</p>
              </div>
            )}
          </div>
        </motion.div>
      </AdminLayout>
    </AdminRoute>
  );
}

import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Package, ShoppingBag } from "lucide-react";
import ProtectedRoute from "../components/ProtectedRoute";
import { useOrders } from "../context/OrdersContext";
import { getOrders } from "../services/orderService";
import { EmptyState } from "../components/EmptyState";
import { Skeleton } from "../components/LoadingSkeleton";
import { useAuth } from "../context/AuthContext";

function StatusBadge({ status }) {
  const colors = {
    CONFIRMED: "bg-blue-100 text-blue-800",
    SHIPPED: "bg-amber-100 text-amber-800",
    DELIVERED: "bg-green-100 text-green-800",
    CANCELLED: "bg-red-100 text-red-800",
    PENDING: "bg-slate-100 text-slate-800",
  };
  const c = colors[status?.toUpperCase()] || "bg-slate-100 text-slate-800";
  return (
    <span
      className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium uppercase ${c}`}
    >
      {status || "PENDING"}
    </span>
  );
}

function OrdersContent() {
  const { orders: localOrders } = useOrders();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { isAuthenticated, loading: authLoading } = useAuth();

  const loadOrders = useCallback(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    getOrders()
      .then((data) => {
        console.log("Orders fetched from API:", data);
        // Log the first order's structure for debugging
        if (data && data.length > 0) {
          console.log("First order structure:", JSON.stringify(data[0], null, 2));
          console.log("Order keys:", Object.keys(data[0]));
        }
        const ordersArray = Array.isArray(data) ? data : [];
        setOrders(ordersArray);
      })
      .catch((err) => {
        console.error("Failed to fetch orders:", err);
        setError(err.response?.data?.message || err.message || "Failed to load orders");
        // Don't clear orders on error - let local orders show as fallback
      })
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authLoading) {
      loadOrders();
    }
  }, [authLoading, loadOrders]);

  const displayOrders = orders.length > 0 ? orders : localOrders;

  if (loading && localOrders.length === 0) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Skeleton className="h-10 w-48 mb-6" />
        <Skeleton className="h-24 w-full rounded-2xl mb-4" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    );
  }

  if (displayOrders.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No orders yet"
        message="Place an order from the cart to see it here."
        actionLabel="Browse products"
        actionHref="/products"
      />
    );
  }

  // Helper to get product info from order (handles different data structures from API)
  // API may return: product.name, productName, product_name, or items[].name
  const getProductName = (order) => {
    if (!order) return "Product";
    // Check nested product object
    if (order.product?.name) return order.product.name;
    // Check flat properties (camelCase and snake_case)
    if (order.productName) return order.productName;
    if (order.product_name) return order.product_name;
    // Check if there's an items array
    if (order.items?.[0]?.name) return order.items[0].name;
    if (order.items?.[0]?.productName) return order.items[0].productName;
    // Check name directly on order
    if (order.name) return order.name;
    return "Product";
  };

  const getProductPrice = (order) => {
    if (!order) return 0;
    let price = 0;
    // Check nested product object
    if (order.product?.price != null) price = order.product.price;
    // Check flat properties (camelCase and snake_case)
    else if (order.productPrice != null) price = order.productPrice;
    else if (order.product_price != null) price = order.product_price;
    // Check items array
    else if (order.items?.[0]?.price != null) price = order.items[0].price;
    // Check price directly on order
    else if (order.price != null) price = order.price;
    // Check total if no individual price
    else if (order.total != null) price = order.total / (order.quantity || 1);
    
    const parsed = parseFloat(price);
    return isNaN(parsed) ? 0 : parsed;
  };

  const getOrderId = (order) => {
    if (!order) return null;
    // Check different possible ID field names
    return order.orderId || order.order_id || order.id || null;
  };

  const getTotal = (order) => {
    // If there's a total field, use it directly
    if (order.total != null) {
      const total = parseFloat(order.total);
      return isNaN(total) ? "0.00" : total.toFixed(2);
    }
    const price = getProductPrice(order);
    const qty = order.quantity || 1;
    return (price * qty).toFixed(2);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto px-4 py-8"
    >
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-slate-800">My Orders</h1>
        <button
          onClick={loadOrders}
          disabled={loading}
          className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition disabled:opacity-50 text-sm font-medium"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-xl bg-yellow-50 text-yellow-800 text-sm">
          {error} {localOrders.length > 0 && "(Showing local orders as fallback)"}
        </div>
      )}

      <ul className="space-y-4">
        {displayOrders.map((order, index) => {
          const orderId = getOrderId(order);
          return (
            <motion.li
              key={orderId || index}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Link
                to={`/orders/${orderId || index}`}
                className="block bg-white rounded-2xl shadow-card p-5 hover:shadow-soft transition"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center">
                      <ShoppingBag className="w-6 h-6 text-slate-400" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">
                        Order #{orderId ? String(orderId).slice(-8) : "—"}
                      </p>
                      <p className="text-sm text-slate-500 mt-0.5">
                        {getProductName(order)} × {order.quantity || 1}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusBadge status={order.status} />
                    <span className="font-semibold text-slate-800 min-w-[80px] text-right">
                      ${getTotal(order)}
                    </span>
                  </div>
                </div>
              </Link>
            </motion.li>
          );
        })}
      </ul>
    </motion.div>
  );
}

export default function Orders() {
  return (
    <ProtectedRoute>
      <OrdersContent />
    </ProtectedRoute>
  );
}

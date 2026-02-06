import React, { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import ProtectedRoute from "../components/ProtectedRoute";
import { useOrders } from "../context/OrdersContext";
import { getOrderById, cancelOrder } from "../services/orderService";
import { Skeleton } from "../components/LoadingSkeleton";

const POLL_INTERVAL = 5000;
const STATUS_FLOW = ["CREATED", "CONFIRMED", "SHIPPED", "DELIVERED"];

function OrderDetailContent() {
  const { id } = useParams();
  const { orders, updateOrderStatus } = useOrders();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const pollRef = useRef(null);
  const simRef = useRef(null);

  const localOrder = orders.find((o) => String(o.orderId) === String(id));

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        const data = await getOrderById(id);
        console.log("Order detail fetched:", data);
        if (data) {
          console.log("Order structure:", JSON.stringify(data, null, 2));
        }
        setOrder(data);
      } catch (err) {
        console.error("Failed to fetch order detail:", err);
        if ((err.response?.status === 404 || err.response?.status === 403) && localOrder) {
          setOrder(localOrder);
        }
      }
    };

    fetchOrder().finally(() => setLoading(false));
    pollRef.current = setInterval(fetchOrder, POLL_INTERVAL);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [id]);

  useEffect(() => {
    if (!localOrder || order?.status === "DELIVERED") return;
    simRef.current = setInterval(() => {
      const idx = STATUS_FLOW.indexOf(order?.status || "CONFIRMED");
      const next = STATUS_FLOW[Math.min(idx + 1, STATUS_FLOW.length - 1)];
      if (next !== order?.status) {
        updateOrderStatus(id, next);
        setOrder((prev) => (prev ? { ...prev, status: next } : prev));
      }
    }, 8000);
    return () => {
      if (simRef.current) clearInterval(simRef.current);
    };
  }, [id, order?.status, localOrder, updateOrderStatus]);

  useEffect(() => {
    if (localOrder && !order && !loading) setOrder(localOrder);
  }, [localOrder, order, loading]);

  if (loading && !localOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <Skeleton className="h-8 w-32 mb-8" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    );
  }

  const displayOrder = order || localOrder;
  if (!displayOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-slate-500 mb-4">Order not found.</p>
        <Link to="/orders" className="text-primary-600 font-medium hover:underline">
          Back to orders
        </Link>
      </div>
    );
  }

  // Helper to get product info from order (handles different data structures from API)
  const getOrderId = () => {
    return displayOrder.orderId || displayOrder.order_id || displayOrder.id || null;
  };

  const getProductName = () => {
    if (displayOrder.product?.name) return displayOrder.product.name;
    if (displayOrder.productName) return displayOrder.productName;
    if (displayOrder.product_name) return displayOrder.product_name;
    if (displayOrder.items?.[0]?.name) return displayOrder.items[0].name;
    if (displayOrder.name) return displayOrder.name;
    return "Product";
  };

  const getProductPrice = () => {
    let price = 0;
    if (displayOrder.product?.price != null) price = displayOrder.product.price;
    else if (displayOrder.productPrice != null) price = displayOrder.productPrice;
    else if (displayOrder.product_price != null) price = displayOrder.product_price;
    else if (displayOrder.items?.[0]?.price != null) price = displayOrder.items[0].price;
    else if (displayOrder.price != null) price = displayOrder.price;
    const parsed = parseFloat(price);
    return isNaN(parsed) ? 0 : parsed;
  };

  const getTotal = () => {
    if (displayOrder.total != null) {
      const total = parseFloat(displayOrder.total);
      return isNaN(total) ? "0.00" : total.toFixed(2);
    }
    const price = getProductPrice();
    const qty = displayOrder.quantity || 1;
    return (price * qty).toFixed(2);
  };

  const statusColors = {
    CONFIRMED: "bg-blue-100 text-blue-800",
    SHIPPED: "bg-amber-100 text-amber-800",
    DELIVERED: "bg-green-100 text-green-800",
    CANCELLED: "bg-red-100 text-red-800",
    PENDING: "bg-slate-100 text-slate-800",
  };
  const statusClass = statusColors[displayOrder.status?.toUpperCase()] || "bg-slate-100 text-slate-800";

  const handleRequestCancel = async () => {
    if (!window.confirm("Cancel this order? This cannot be undone.")) return;
    setCancelling(true);
    try {
      const updated = await cancelOrder(id);
      setOrder(updated);
      updateOrderStatus(id, "CANCELLED");
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to cancel order";
      alert(msg);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-2xl mx-auto px-4 py-8"
    >
      <Link
        to="/orders"
        className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-8 font-medium"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to orders
      </Link>

      <div className="bg-white rounded-2xl shadow-card p-6">
        <h1 className="text-2xl font-bold text-slate-800 mb-4">
          Order #{getOrderId() ? String(getOrderId()).slice(-8) : "—"}
        </h1>
        <div className="flex items-center gap-2 mb-6">
          <span className="text-slate-500">Status:</span>
          <span
            className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${statusClass}`}
          >
            {displayOrder.status || "CONFIRMED"}
          </span>
        </div>
        <div className="border-t border-slate-100 pt-4">
          <p className="font-medium text-slate-800">{getProductName()}</p>
          <p className="text-slate-500 text-sm">Qty: {displayOrder.quantity || 1}</p>
          <p className="text-slate-500 text-sm">Price: ${getProductPrice().toFixed(2)} each</p>
          <p className="text-primary-600 font-bold mt-2 text-lg">
            Total: ${getTotal()}
          </p>
        </div>
        {(displayOrder.status === "CONFIRMED" || displayOrder.status === "CREATED") && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={handleRequestCancel}
              disabled={cancelling}
              className="px-4 py-2 rounded-xl border border-red-200 text-red-700 font-medium hover:bg-red-50 transition disabled:opacity-50"
            >
              {cancelling ? "Cancelling..." : "Request cancellation"}
            </button>
          </div>
        )}
        <p className="mt-4 text-xs text-slate-400">
          Status updates every 5 seconds.
        </p>
      </div>
    </motion.div>
  );
}

export default function OrderDetail() {
  return (
    <ProtectedRoute>
      <OrderDetailContent />
    </ProtectedRoute>
  );
}

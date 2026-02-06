import React from "react";
import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { CheckCircle } from "lucide-react";
import ProtectedRoute from "../components/ProtectedRoute";

function OrderConfirmationContent() {
  const location = useLocation();
  const orderIds = location.state?.orderIds ?? [];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-lg mx-auto px-4 py-16 text-center"
    >
      <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-6">
        <CheckCircle className="w-12 h-12 text-green-600" />
      </div>
      <h1 className="text-2xl font-bold text-slate-800 mb-2">Order confirmed</h1>
      <p className="text-slate-500 mb-6">
        Thank you for your order. {orderIds.length > 0 && `Order #${orderIds[0]}`}
      </p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link
          to="/orders"
          className="inline-flex justify-center py-3 px-6 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition"
        >
          View orders
        </Link>
        <Link
          to="/products"
          className="inline-flex justify-center py-3 px-6 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition"
        >
          Continue shopping
        </Link>
      </div>
    </motion.div>
  );
}

export default function OrderConfirmation() {
  return (
    <ProtectedRoute>
      <OrderConfirmationContent />
    </ProtectedRoute>
  );
}

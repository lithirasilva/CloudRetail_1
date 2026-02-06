import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Package, ShoppingCart } from "lucide-react";

export function EmptyState({
  icon: Icon = Package,
  title = "Nothing here yet",
  message = "Get started by adding something.",
  actionLabel = "Browse products",
  actionHref = "/products",
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 px-4 text-center"
    >
      <div className="w-20 h-20 rounded-full bg-slate-100 flex items-center justify-center mb-4">
        <Icon className="w-10 h-10 text-slate-400" />
      </div>
      <h3 className="text-lg font-semibold text-slate-800 mb-1">{title}</h3>
      <p className="text-slate-500 mb-6 max-w-sm">{message}</p>
      <Link
        to={actionHref}
        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-500 text-white font-medium hover:bg-primary-600 transition shadow-soft"
      >
        {actionLabel}
      </Link>
    </motion.div>
  );
}

function EmptyCart() {
  return (
    <EmptyState
      icon={ShoppingCart}
      title="Your cart is empty"
      message="Add items from the products page to get started."
      actionLabel="Shop products"
      actionHref="/products"
    />
  );
}

export { EmptyCart };

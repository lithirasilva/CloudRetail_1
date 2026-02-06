import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCart } from "../context/CartContext";
import { EmptyCart } from "../components/EmptyState";

const TAX_RATE = 0.1;

export default function Cart() {
  const { items, subtotal, updateQuantity, removeFromCart } = useCart();
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;

  if (items.length === 0) {
    return <EmptyCart />;
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto px-4 py-8"
    >
      <h1 className="text-3xl font-bold text-slate-800 mb-2">Shopping Cart</h1>
      <p className="text-slate-500 mb-8">{items.length} item(s)</p>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
          {items.map(({ product, quantity }) => (
            <motion.div
              key={product.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-2xl shadow-card p-4 flex flex-col sm:flex-row gap-4"
            >
              <div className="w-full sm:w-24 h-24 bg-slate-100 rounded-xl flex items-center justify-center text-2xl text-slate-400 flex-shrink-0">
                {product.name?.charAt(0) || "?"}
              </div>
              <div className="flex-1 min-w-0">
                <Link
                  to={`/products/${product.id}`}
                  className="font-semibold text-slate-800 hover:text-primary-600 truncate block"
                >
                  {product.name}
                </Link>
                <p className="text-primary-600 font-bold mt-1">
                  ${Number(product.price).toFixed(2)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => updateQuantity(product.id, quantity - 1)}
                    className="p-2 hover:bg-slate-50 transition"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="px-3 py-1 min-w-[2rem] text-center text-sm font-medium">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(product.id, quantity + 1)}
                    className="p-2 hover:bg-slate-50 transition"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCart(product.id)}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition"
                  aria-label="Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="sm:ml-auto font-semibold text-slate-800">
                ${(product.price * quantity).toFixed(2)}
              </div>
            </motion.div>
          ))}
        </div>

        <div>
          <div className="bg-white rounded-2xl shadow-card p-6 sticky top-24">
            <h2 className="text-lg font-bold text-slate-800 mb-4">Order Summary</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>${subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Tax (10%)</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-slate-800 pt-2 border-t border-slate-100">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
            <Link
              to="/checkout"
              className="mt-6 w-full block text-center py-3 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition shadow-soft"
            >
              Proceed to Checkout
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

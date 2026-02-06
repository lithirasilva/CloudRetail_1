import React, { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import ProtectedRoute from "../components/ProtectedRoute";
import { useCart } from "../context/CartContext";
import { useOrders } from "../context/OrdersContext";
import { createOrder } from "../services/orderService";
import { useToast } from "../hooks/useToast";

const TAX_RATE = 0.1;
const STEPS = ["Shipping", "Delivery", "Payment", "Review"];

function CheckoutContent() {
  const { items, subtotal, clearCart } = useCart();
  const { addOrder } = useOrders();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const [shipping, setShipping] = useState({ fullName: "", address: "", city: "", postalCode: "", country: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [deliveryOption, setDeliveryOption] = useState("standard");
  const [paymentMethod, setPaymentMethod] = useState("card");

  if (items.length === 0) {
    return <Navigate to="/cart" replace />;
  }

  const tax = subtotal * TAX_RATE;
  const deliveryCost = deliveryOption === "express" ? 9.99 : 0;
  const total = subtotal + tax + deliveryCost;

  const validateShipping = () => {
    const e = {};
    if (!shipping.fullName.trim()) e.fullName = "Full name is required";
    if (!shipping.address.trim()) e.address = "Street address is required";
    if (!shipping.city.trim()) e.city = "City is required";
    if (!shipping.postalCode.trim()) e.postalCode = "Postal code is required";
    if (!shipping.country.trim()) e.country = "Country is required";
    setFieldErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && !validateShipping()) {
      error("Please fill in all required shipping fields.");
      return;
    }
    setErrMsg("");
    if (step < 4) setStep(step + 1);
  };

  const handleBack = () => {
    setErrMsg("");
    if (step > 1) setStep(step - 1);
  };

  const handlePlaceOrder = async () => {
    setErrMsg("");
    setLoading(true);
    const orderIds = [];
    try {
      for (const { product, quantity } of items) {
        const order = await createOrder(product.id, quantity);
        addOrder(order);
        orderIds.push(order.orderId);
      }
      clearCart();
      success("Order placed successfully");
      navigate("/order-confirmation", { state: { orderIds } });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (err.response?.data?.available != null
          ? `Insufficient stock (available: ${err.response.data.available})`
          : "Order failed. Please try again.");
      setErrMsg(msg);
      error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto px-4 py-8"
    >
      <h1 className="text-3xl font-bold text-slate-800 mb-2">Checkout</h1>
      <div className="flex gap-2 mb-8">
        {STEPS.map((label, i) => (
          <span
            key={label}
            className={`text-sm font-medium ${i + 1 <= step ? "text-primary-600" : "text-slate-400"}`}
          >
            {i + 1}. {label}
            {i < STEPS.length - 1 && <span className="ml-2">→</span>}
          </span>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="bg-white rounded-2xl shadow-card p-6"
              >
                <h2 className="text-lg font-semibold text-slate-800 mb-4">Shipping address</h2>
                <div className="space-y-4">
                  <div>
                    <input
                      type="text"
                      placeholder="Full name *"
                      value={shipping.fullName}
                      onChange={(e) => {
                        setShipping((s) => ({ ...s, fullName: e.target.value }));
                        setFieldErrors((f) => ({ ...f, fullName: undefined }));
                      }}
                      className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-primary-500/20 outline-none ${
                        fieldErrors.fullName ? "border-red-400" : "border-slate-200 focus:border-primary-500"
                      }`}
                    />
                    {fieldErrors.fullName && <p className="text-sm text-red-600 mt-1">{fieldErrors.fullName}</p>}
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Street address *"
                      value={shipping.address}
                      onChange={(e) => {
                        setShipping((s) => ({ ...s, address: e.target.value }));
                        setFieldErrors((f) => ({ ...f, address: undefined }));
                      }}
                      className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-primary-500/20 outline-none ${
                        fieldErrors.address ? "border-red-400" : "border-slate-200 focus:border-primary-500"
                      }`}
                    />
                    {fieldErrors.address && <p className="text-sm text-red-600 mt-1">{fieldErrors.address}</p>}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <input
                        type="text"
                        placeholder="City *"
                        value={shipping.city}
                        onChange={(e) => {
                          setShipping((s) => ({ ...s, city: e.target.value }));
                          setFieldErrors((f) => ({ ...f, city: undefined }));
                        }}
                        className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-primary-500/20 outline-none ${
                          fieldErrors.city ? "border-red-400" : "border-slate-200 focus:border-primary-500"
                        }`}
                      />
                      {fieldErrors.city && <p className="text-sm text-red-600 mt-1">{fieldErrors.city}</p>}
                    </div>
                    <div>
                      <input
                        type="text"
                        placeholder="Postal code *"
                        value={shipping.postalCode}
                        onChange={(e) => {
                          setShipping((s) => ({ ...s, postalCode: e.target.value }));
                          setFieldErrors((f) => ({ ...f, postalCode: undefined }));
                        }}
                        className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-primary-500/20 outline-none ${
                          fieldErrors.postalCode ? "border-red-400" : "border-slate-200 focus:border-primary-500"
                        }`}
                      />
                      {fieldErrors.postalCode && <p className="text-sm text-red-600 mt-1">{fieldErrors.postalCode}</p>}
                    </div>
                  </div>
                  <div>
                    <input
                      type="text"
                      placeholder="Country *"
                      value={shipping.country}
                      onChange={(e) => {
                        setShipping((s) => ({ ...s, country: e.target.value }));
                        setFieldErrors((f) => ({ ...f, country: undefined }));
                      }}
                      className={`w-full px-4 py-2.5 rounded-xl border focus:ring-2 focus:ring-primary-500/20 outline-none ${
                        fieldErrors.country ? "border-red-400" : "border-slate-200 focus:border-primary-500"
                      }`}
                    />
                    {fieldErrors.country && <p className="text-sm text-red-600 mt-1">{fieldErrors.country}</p>}
                  </div>
                </div>
              </motion.div>
            )}
            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="bg-white rounded-2xl shadow-card p-6"
              >
                <h2 className="text-lg font-semibold text-slate-800 mb-4">Delivery option</h2>
                <div className="space-y-3">
                  <label className="flex items-center justify-between p-4 rounded-xl border-2 border-slate-200 cursor-pointer hover:bg-slate-50">
                    <input type="radio" name="delivery" checked={deliveryOption === "standard"} onChange={() => setDeliveryOption("standard")} className="mr-3" />
                    <span className="font-medium">Standard (5–7 days)</span>
                    <span className="text-primary-600 font-bold">Free</span>
                  </label>
                  <label className="flex items-center justify-between p-4 rounded-xl border-2 border-slate-200 cursor-pointer hover:bg-slate-50">
                    <input type="radio" name="delivery" checked={deliveryOption === "express"} onChange={() => setDeliveryOption("express")} className="mr-3" />
                    <span className="font-medium">Express (2–3 days)</span>
                    <span className="text-primary-600 font-bold">$9.99</span>
                  </label>
                </div>
              </motion.div>
            )}
            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="bg-white rounded-2xl shadow-card p-6"
              >
                <h2 className="text-lg font-semibold text-slate-800 mb-4">Payment method</h2>
                <div className="space-y-3">
                  <label className="flex items-center p-4 rounded-xl border-2 border-slate-200 cursor-pointer hover:bg-slate-50">
                    <input type="radio" name="payment" checked={paymentMethod === "card"} onChange={() => setPaymentMethod("card")} className="mr-3" />
                    <span className="font-medium">Credit / Debit card</span>
                  </label>
                  <label className="flex items-center p-4 rounded-xl border-2 border-slate-200 cursor-pointer hover:bg-slate-50">
                    <input type="radio" name="payment" checked={paymentMethod === "paypal"} onChange={() => setPaymentMethod("paypal")} className="mr-3" />
                    <span className="font-medium">PayPal</span>
                  </label>
                </div>
                <p className="text-slate-500 text-sm mt-4">Payment details are collected on the next step in a secure flow.</p>
              </motion.div>
            )}
            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="bg-white rounded-2xl shadow-card p-6 space-y-4"
              >
                <h2 className="text-lg font-semibold text-slate-800">Order review</h2>
                <div>
                  <p className="text-sm text-slate-500 mb-1">Shipping to</p>
                  <p className="text-slate-800">{shipping.fullName}, {shipping.address}, {shipping.city} {shipping.postalCode}, {shipping.country}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 mb-1">Delivery</p>
                  <p className="text-slate-800">{deliveryOption === "express" ? "Express (2–3 days) — $9.99" : "Standard (5–7 days) — Free"}</p>
                </div>
                <div>
                  <p className="text-sm text-slate-500 mb-1">Payment</p>
                  <p className="text-slate-800">{paymentMethod === "card" ? "Credit / Debit card" : "PayPal"}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex gap-3 mt-6">
            {step > 1 && (
              <button type="button" onClick={handleBack} className="px-6 py-2.5 rounded-xl border border-slate-200 font-medium text-slate-700 hover:bg-slate-50">
                Back
              </button>
            )}
            {step < 4 ? (
              <button type="button" onClick={handleNext} className="px-6 py-2.5 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700">
                Next
              </button>
            ) : null}
          </div>
        </div>

        <div>
          <div className="bg-white rounded-2xl shadow-card p-6 sticky top-24">
            <h2 className="text-lg font-semibold text-slate-800 mb-4">Order summary</h2>
            <ul className="space-y-2 mb-4">
              {items.map(({ product, quantity }) => (
                <li key={product.id} className="flex justify-between text-sm text-slate-600">
                  <span>{product.name} × {quantity}</span>
                  <span>${(product.price * quantity).toFixed(2)}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-slate-100 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Tax (10%)</span><span>${tax.toFixed(2)}</span></div>
              {deliveryOption === "express" && (
                <div className="flex justify-between text-slate-600"><span>Express delivery</span><span>$9.99</span></div>
              )}
              <div className="flex justify-between font-bold text-slate-800 pt-2"><span>Total</span><span>${total.toFixed(2)}</span></div>
            </div>
            {errMsg && <p className="mt-4 text-sm text-red-600">{errMsg}</p>}
            {step === 4 && (
              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={loading}
                className="mt-6 w-full py-3 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Placing order..." : "Place order"}
              </button>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function Checkout() {
  return (
    <ProtectedRoute>
      <CheckoutContent />
    </ProtectedRoute>
  );
}

import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Package, ShoppingBag, DollarSign, TrendingUp } from "lucide-react";
import AdminRoute from "../components/AdminRoute";
import { getProducts } from "../services/productService";
import { getOrdersAdmin } from "../services/orderService";
import { useAuth } from "../context/AuthContext";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

const statCards = [
  { key: "revenue", label: "Revenue", icon: DollarSign, color: "bg-primary-500" },
  { key: "orders", label: "Orders", icon: ShoppingBag, color: "bg-green-500" },
  { key: "products", label: "Products", icon: Package, color: "bg-amber-500" },
  { key: "growth", label: "Growth", icon: TrendingUp, color: "bg-slate-600" },
];

import AdminLayout from "../components/AdminLayout";

// Helper functions to extract data from orders regardless of format
const getProductPrice = (order) => {
  if (!order) return 0;
  let price = 0;
  if (order.product?.price != null) price = order.product.price;
  else if (order.productPrice != null) price = order.productPrice;
  else if (order.product_price != null) price = order.product_price;
  else if (order.price != null) price = order.price;
  const parsed = parseFloat(price);
  return isNaN(parsed) ? 0 : parsed;
};

const getOrderTotal = (order) => {
  if (!order) return 0;
  if (order.total != null) {
    const total = parseFloat(order.total);
    return isNaN(total) ? 0 : total;
  }
  const price = getProductPrice(order);
  const qty = order.quantity || 1;
  return price * qty;
};

function DashboardContent() {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated, isAdmin, loading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && isAuthenticated && isAdmin) {
      console.log("Loading dashboard data...", { isAuthenticated, isAdmin });
      Promise.all([getProducts(), getOrdersAdmin()])
        .then(([p, o]) => {
          console.log("Dashboard data loaded:", { products: p, orders: o });
          // Log the first order's structure for debugging
          if (o && o.length > 0) {
            console.log("Dashboard first order structure:", JSON.stringify(o[0], null, 2));
          }
          setProducts(Array.isArray(p) ? p : []);
          setOrders(Array.isArray(o) ? o : []);
        })
        .catch((err) => {
          console.error("Failed to load dashboard data:", err);
          console.error("Error details:", {
            status: err.response?.status,
            data: err.response?.data,
            message: err.message
          });
        })
        .finally(() => setLoading(false));
    } else if (!authLoading) {
      console.log("Dashboard: User not authenticated or not admin", { isAuthenticated, isAdmin });
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, isAdmin]);

  const revenue = orders.reduce((sum, o) => sum + getOrderTotal(o), 0);
  const stats = {
    revenue: `$${revenue.toFixed(2)}`,
    orders: orders.length,
    products: products.length,
    growth: "+12%",
  };

  const chartData = [
    { name: "Mon", value: 4 },
    { name: "Tue", value: 3 },
    { name: "Wed", value: 6 },
    { name: "Thu", value: 5 },
    { name: "Fri", value: 8 },
    { name: "Sat", value: 7 },
    { name: "Sun", value: 5 },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-8"
    >
      <div>
        <h1 className="text-2xl font-bold text-slate-800 mb-1">Dashboard</h1>
        <p className="text-slate-500">Overview of your store</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ key, label, icon: Icon, color }) => (
          <motion.div
            key={key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-card p-6"
          >
            <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}>
              <Icon className="w-5 h-5 text-white" />
            </div>
            <p className="text-sm text-slate-500 font-medium">{label}</p>
            <p className="text-2xl font-bold text-slate-800 mt-1">
              {loading ? "—" : stats[key]}
            </p>
          </motion.div>
        ))}
      </div>

      <div className="bg-white rounded-2xl shadow-card p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4">
          Orders (Last 7 days)
        </h2>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
              <YAxis stroke="#64748b" fontSize={12} />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                }}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="#0ea5e9"
                fill="#0ea5e9"
                fillOpacity={0.2}
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </motion.div>
  );
}

export default function AdminDashboard() {
  return (
    <AdminRoute>
      <AdminLayout>
        <DashboardContent />
      </AdminLayout>
    </AdminRoute>
  );
}

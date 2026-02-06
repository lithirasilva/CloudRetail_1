/**
 * OrdersContext - stores orders created in session (backend has no GET /orders yet)
 * When backend adds GET /orders and GET /orders/:id, API calls will be used
 */
import React, { createContext, useContext, useState, useEffect } from 'react';

const OrdersContext = createContext(null);
const ORDERS_KEY = 'cloudretail_orders';

export function OrdersProvider({ children }) {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(ORDERS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setOrders(Array.isArray(parsed) ? parsed : []);
      }
    } catch {
      setOrders([]);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }, [orders]);

  const addOrder = (order) => {
    setOrders((prev) => [order, ...prev]);
  };

  const updateOrderStatus = (orderId, status) => {
    setOrders((prev) =>
      prev.map((o) =>
        String(o.orderId) === String(orderId) ? { ...o, status } : o
      )
    );
  };

  const value = {
    orders,
    addOrder,
    updateOrderStatus,
  };

  return (
    <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
  );
}

export function useOrders() {
  const ctx = useContext(OrdersContext);
  if (!ctx) throw new Error('useOrders must be used within OrdersProvider');
  return ctx;
}

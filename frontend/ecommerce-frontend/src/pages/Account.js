import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { User, MapPin, Package } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const ADDRESSES_KEY = "cloudretail_addresses";

function getStoredAddresses() {
  try {
    const s = localStorage.getItem(ADDRESSES_KEY);
    const parsed = s ? JSON.parse(s) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function setStoredAddresses(addrs) {
  localStorage.setItem(ADDRESSES_KEY, JSON.stringify(addrs));
}

export default function Account() {
  const { user } = useAuth();
  const [addresses, setAddresses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ label: "", address: "", city: "", postalCode: "" });
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    setAddresses(getStoredAddresses());
  }, []);

  const saveAddress = () => {
    if (!form.address.trim() || !form.city.trim() || !form.postalCode.trim()) return;
    const newAddr = {
      id: editingId || Date.now().toString(),
      label: form.label.trim() || "Address",
      address: form.address.trim(),
      city: form.city.trim(),
      postalCode: form.postalCode.trim(),
    };
    let next = addresses.filter((a) => a.id !== editingId);
    next = [...next, newAddr];
    setStoredAddresses(next);
    setAddresses(next);
    setShowForm(false);
    setEditingId(null);
    setForm({ label: "", address: "", city: "", postalCode: "" });
  };

  const deleteAddress = (id) => {
    const next = addresses.filter((a) => a.id !== id);
    setStoredAddresses(next);
    setAddresses(next);
  };

  const startEdit = (addr) => {
    setForm({
      label: addr.label || "",
      address: addr.address || "",
      city: addr.city || "",
      postalCode: addr.postalCode || "",
    });
    setEditingId(addr.id);
    setShowForm(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-4xl mx-auto px-4 py-8"
    >
      <h1 className="text-2xl font-bold text-slate-800 mb-8">Account</h1>

      <section className="bg-white rounded-2xl shadow-card p-6 mb-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <User className="w-5 h-5" />
          Profile
        </h2>
        <dl className="grid gap-2 text-sm">
          <dt className="text-slate-500">Email</dt>
          <dd className="font-medium text-slate-800">{user?.email || user?.username || "—"}</dd>
        </dl>
        <p className="text-slate-500 text-sm mt-2">Profile details are managed by your sign-in provider.</p>
      </section>

      <section className="bg-white rounded-2xl shadow-card p-6 mb-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <MapPin className="w-5 h-5" />
          Saved addresses
        </h2>
        {addresses.length === 0 && !showForm && (
          <p className="text-slate-500 text-sm mb-4">No saved addresses. Add one for faster checkout.</p>
        )}
        <ul className="space-y-3 mb-4">
          {addresses.map((addr) => (
            <li
              key={addr.id}
              className="flex items-start justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
            >
              <div>
                <p className="font-medium text-slate-800">{addr.label}</p>
                <p className="text-sm text-slate-600">{addr.address}, {addr.city} {addr.postalCode}</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => startEdit(addr)} className="text-sm text-primary-600 hover:underline">Edit</button>
                <button type="button" onClick={() => deleteAddress(addr.id)} className="text-sm text-red-600 hover:underline">Remove</button>
              </div>
            </li>
          ))}
        </ul>
        {showForm ? (
          <div className="p-4 rounded-xl border border-slate-200 space-y-3">
            <input
              type="text"
              placeholder="Label (e.g. Home)"
              value={form.label}
              onChange={(e) => setForm((f) => ({ ...f, label: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
            <input
              type="text"
              placeholder="Street address *"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              className="w-full px-3 py-2 rounded-lg border border-slate-200"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="City *"
                value={form.city}
                onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
              <input
                type="text"
                placeholder="Postal code *"
                value={form.postalCode}
                onChange={(e) => setForm((f) => ({ ...f, postalCode: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={saveAddress} className="px-4 py-2 rounded-lg bg-slate-800 text-white text-sm font-medium">Save</button>
              <button type="button" onClick={() => { setShowForm(false); setEditingId(null); setForm({ label: "", address: "", city: "", postalCode: "" }); }} className="px-4 py-2 rounded-lg border border-slate-200 text-sm">Cancel</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setShowForm(true)} className="text-primary-600 font-medium hover:underline text-sm">
            + Add address
          </button>
        )}
      </section>

      <section className="bg-white rounded-2xl shadow-card p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Package className="w-5 h-5" />
          Orders
        </h2>
        <p className="text-slate-500 text-sm mb-4">View and track your order history.</p>
        <Link to="/orders" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 text-white text-sm font-medium hover:bg-slate-700">
          View orders
        </Link>
      </section>
    </motion.div>
  );
}

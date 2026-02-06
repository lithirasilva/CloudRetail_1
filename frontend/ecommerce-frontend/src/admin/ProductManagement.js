import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Package, Plus, Pencil, Trash2, X } from "lucide-react";
import AdminRoute from "../components/AdminRoute";
import AdminLayout from "../components/AdminLayout";
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from "../services/productService";
import { TableRowSkeleton } from "../components/LoadingSkeleton";
import { useToast } from "../hooks/useToast";

const initialForm = {
  name: "",
  price: "",
  category: "",
  description: "",
  stock: "99",
  image_url: "",
  discount_percent: "0",
};

function ProductForm({ product, onSubmit, onCancel, loading, error: submitError }) {
  const [form, setForm] = useState(
    product
      ? {
          name: product.name || "",
          price: String(product.price ?? ""),
          category: product.category || "",
          description: product.description || "",
          stock: String(product.stock != null ? product.stock : 99),
          image_url: product.image_url || "",
          discount_percent: String(product.discount_percent != null ? product.discount_percent : 0),
        }
      : { ...initialForm }
  );
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Name is required";
    const price = Number(form.price);
    if (form.price === "" || Number.isNaN(price) || price < 0)
      e.price = "Price must be a non-negative number";
    const stock = parseInt(form.stock, 10);
    if (form.stock !== "" && (Number.isNaN(stock) || stock < 0))
      e.stock = "Stock must be a non-negative integer";
    const discount = parseInt(form.discount_percent, 10);
    if (form.discount_percent !== "" && (Number.isNaN(discount) || discount < 0 || discount > 100))
      e.discount_percent = "Discount must be 0–100";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({
      name: form.name.trim(),
      price: Number(form.price),
      category: form.category.trim() || undefined,
      description: form.description.trim() || undefined,
      stock: parseInt(form.stock, 10) || 0,
      image_url: form.image_url.trim() || undefined,
      discount_percent: parseInt(form.discount_percent, 10) || 0,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {submitError && (
        <p className="text-sm text-red-600 bg-red-50 p-3 rounded-xl">{submitError}</p>
      )}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none"
          placeholder="Product name"
          maxLength={255}
        />
        {errors.name && <p className="text-sm text-red-600 mt-1">{errors.name}</p>}
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Price *</label>
        <input
          type="number"
          step="0.01"
          min="0"
          value={form.price}
          onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
          className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none"
          placeholder="0.00"
        />
        {errors.price && <p className="text-sm text-red-600 mt-1">{errors.price}</p>}
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
        <input
          type="text"
          value={form.category}
          onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
          className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none"
          placeholder="e.g. Electronics"
          maxLength={100}
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
        <textarea
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none resize-none"
          rows={3}
          placeholder="Product description"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Stock</label>
        <input
          type="number"
          min="0"
          value={form.stock}
          onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))}
          className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none"
        />
        {errors.stock && <p className="text-sm text-red-600 mt-1">{errors.stock}</p>}
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Image URL</label>
        <input
          type="url"
          value={form.image_url}
          onChange={(e) => setForm((f) => ({ ...f, image_url: e.target.value }))}
          className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none"
          placeholder="https://..."
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Discount %</label>
        <input
          type="number"
          min="0"
          max="100"
          value={form.discount_percent}
          onChange={(e) => setForm((f) => ({ ...f, discount_percent: e.target.value }))}
          className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none"
        />
        {errors.discount_percent && <p className="text-sm text-red-600 mt-1">{errors.discount_percent}</p>}
      </div>
      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={loading}
          className="flex-1 py-2.5 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition disabled:opacity-50"
        >
          {loading ? "Saving..." : product ? "Update" : "Create"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function ProductManagement() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const { success, error } = useToast();

  const loadProducts = () => {
    setLoading(true);
    getProducts()
      .then(setProducts)
      .catch(() => {
        setProducts([]);
        error("Failed to load products");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleCreate = () => setModal({ type: "create" });
  const handleEdit = (p) => setModal({ type: "edit", product: p });
  const handleCloseModal = () => {
    setModal(null);
    setFormError("");
  };

  const handleSubmit = async (payload) => {
    setFormError("");
    setFormLoading(true);
    try {
      if (modal.type === "create") {
        await createProduct(payload);
        success("Product created");
      } else {
        await updateProduct(modal.product.id, payload);
        success("Product updated");
      }
      handleCloseModal();
      loadProducts();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.errors?.join?.(", ") ||
        "Failed to save product";
      setFormError(msg);
      error(msg);
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteClick = (p) => setDeleteConfirm(p);
  const handleDeleteConfirm = async () => {
    if (!deleteConfirm) return;
    setFormLoading(true);
    try {
      await deleteProduct(deleteConfirm.id);
      success("Product deleted");
      setDeleteConfirm(null);
      loadProducts();
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to delete product";
      error(msg);
    } finally {
      setFormLoading(false);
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
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">Products</h1>
              <p className="text-slate-500 text-sm">Manage your catalog</p>
            </div>
            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition"
            >
              <Plus className="w-4 h-4" />
              Add product
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow-card overflow-hidden">
            {loading ? (
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Product
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Category
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Price
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Stock
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-600">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3].map((i) => (
                    <TableRowSkeleton key={i} cols={5} />
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Product
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Category
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Price
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Stock
                    </th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-600">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr
                      key={p.id}
                      className="border-b border-slate-50 hover:bg-slate-50/50 transition"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
                            {p.name?.charAt(0) || "?"}
                          </div>
                          <span className="font-medium text-slate-800">{p.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.category || "—"}</td>
                      <td className="px-4 py-3 text-slate-600">
                        ${Number(p.price).toFixed(2)}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {p.stock != null ? p.stock : "—"}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleEdit(p)}
                          className="p-2 text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition"
                          aria-label="Edit"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(p)}
                          className="p-2 text-red-500 hover:text-red-700 rounded-lg hover:bg-red-50 transition ml-1"
                          aria-label="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {!loading && products.length === 0 && (
              <div className="py-16 text-center text-slate-500">No products yet.</div>
            )}
          </div>
        </motion.div>

        <AnimatePresence>
          {modal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
              onClick={handleCloseModal}
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto"
              >
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-slate-800">
                    {modal.type === "create" ? "Add product" : "Edit product"}
                  </h2>
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <ProductForm
                  product={modal.product}
                  onSubmit={handleSubmit}
                  onCancel={handleCloseModal}
                  loading={formLoading}
                  error={formError}
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {deleteConfirm && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
              onClick={() => setDeleteConfirm(null)}
            >
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0.95 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6"
              >
                <h3 className="text-lg font-bold text-slate-800 mb-2">Delete product?</h3>
                <p className="text-slate-600 text-sm mb-4">
                  "{deleteConfirm.name}" will be removed. This cannot be undone.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleDeleteConfirm}
                    disabled={formLoading}
                    className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition disabled:opacity-50"
                  >
                    {formLoading ? "Deleting..." : "Delete"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(null)}
                    disabled={formLoading}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </AdminLayout>
    </AdminRoute>
  );
}

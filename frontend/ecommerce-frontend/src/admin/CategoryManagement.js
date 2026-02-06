import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { FolderTree, Plus, Pencil, Trash2, X } from "lucide-react";
import AdminRoute from "../components/AdminRoute";
import AdminLayout from "../components/AdminLayout";
import {
  getCategoriesAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../services/productService";
import { TableRowSkeleton } from "../components/LoadingSkeleton";
import { useToast } from "../hooks/useToast";
import { useAuth } from "../context/AuthContext";

export default function CategoryManagement() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [formLoading, setFormLoading] = useState(false);
  const [formName, setFormName] = useState("");
  const [formVisible, setFormVisible] = useState(true);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const { success, error } = useToast();
  const { isAuthenticated, isAdmin, loading: authLoading } = useAuth();

  const loadCategories = () => {
    setLoading(true);
    getCategoriesAdmin()
      .then((data) => {
        console.log("Categories loaded:", data);
        setCategories(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        console.error("Failed to load categories:", err);
        setCategories([]);
        const msg = err.response?.data?.message || err.message || "Failed to load categories";
        error(msg);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (!authLoading && isAuthenticated && isAdmin) {
      loadCategories();
    }
  }, [authLoading, isAuthenticated, isAdmin]);

  const handleCreate = () => {
    setFormName("");
    setFormVisible(true);
    setModal({ type: "create" });
  };

  const handleEdit = (c) => {
    setFormName(c.name);
    setFormVisible(c.is_visible !== false);
    setModal({ type: "edit", category: c });
  };

  const handleCloseModal = () => setModal(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formName.trim()) {
      error("Category name is required");
      return;
    }
    setFormLoading(true);
    try {
      if (modal.type === "create") {
        await createCategory({ name: formName.trim() });
        success("Category created");
      } else {
        await updateCategory(modal.category.id, { name: formName.trim(), is_visible: formVisible });
        success("Category updated");
      }
      handleCloseModal();
      loadCategories();
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to save category";
      error(msg);
    } finally {
      setFormLoading(false);
    }
  };

  const handleToggleVisible = async (c) => {
    try {
      await updateCategory(c.id, { is_visible: !c.is_visible });
      success(c.is_visible ? "Category hidden" : "Category visible");
      loadCategories();
    } catch (err) {
      error(err.response?.data?.message || "Failed to update");
    }
  };

  const handleDeleteClick = (c) => setDeleteConfirm(c);
  const handleDeleteConfirm = async () => {
    if (!deleteConfirm) return;
    setFormLoading(true);
    try {
      await deleteCategory(deleteConfirm.id);
      success("Category deleted");
      setDeleteConfirm(null);
      loadCategories();
    } catch (err) {
      error(err.response?.data?.message || "Failed to delete");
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
              <h1 className="text-2xl font-bold text-slate-800">Categories</h1>
              <p className="text-slate-500 text-sm">Manage product categories and visibility</p>
            </div>
            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition"
            >
              <Plus className="w-4 h-4" />
              Add category
            </button>
          </div>

          <div className="bg-white rounded-2xl shadow-card overflow-hidden">
            {loading ? (
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">Name</th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">Visibility</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3].map((i) => (
                    <TableRowSkeleton key={i} cols={3} />
                  ))}
                </tbody>
              </table>
            ) : (
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">Name</th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">Visibility</th>
                    <th className="text-right px-4 py-3 text-sm font-semibold text-slate-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition">
                      <td className="px-4 py-3 font-medium text-slate-800">{c.name}</td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleVisible(c)}
                          className={`text-sm font-medium px-2.5 py-1 rounded-lg ${c.is_visible ? "bg-green-100 text-green-800" : "bg-slate-200 text-slate-600"}`}
                        >
                          {c.is_visible ? "Visible" : "Hidden"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button type="button" onClick={() => handleEdit(c)} className="p-2 text-slate-500 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition" aria-label="Edit">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button type="button" onClick={() => handleDeleteClick(c)} className="p-2 text-red-500 hover:text-red-700 rounded-lg hover:bg-red-50 transition ml-1" aria-label="Delete">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {!loading && categories.length === 0 && (
              <div className="py-16 text-center text-slate-500">No categories yet. Add one or run DB seed.</div>
            )}
          </div>
        </motion.div>

        <AnimatePresence>
          {modal && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={handleCloseModal}>
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-bold text-slate-800">{modal.type === "create" ? "Add category" : "Edit category"}</h2>
                  <button type="button" onClick={handleCloseModal} className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition" aria-label="Close">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Name *</label>
                    <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} className="w-full px-4 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none" placeholder="Category name" maxLength={100} />
                  </div>
                  {modal.type === "edit" && (
                    <label className="flex items-center gap-2 text-sm text-slate-700">
                      <input type="checkbox" checked={formVisible} onChange={(e) => setFormVisible(e.target.checked)} className="rounded border-slate-300" />
                      Visible (show in store)
                    </label>
                  )}
                  <div className="flex gap-3 pt-2">
                    <button type="submit" disabled={formLoading} className="flex-1 py-2.5 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition disabled:opacity-50">
                      {formLoading ? "Saving..." : modal.type === "create" ? "Create" : "Update"}
                    </button>
                    <button type="button" onClick={handleCloseModal} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition">
                      Cancel
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {deleteConfirm && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={() => setDeleteConfirm(null)}>
              <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} exit={{ scale: 0.95 }} onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6">
                <h3 className="text-lg font-bold text-slate-800 mb-2">Delete category?</h3>
                <p className="text-slate-600 text-sm mb-4">"{deleteConfirm.name}" will be removed. Products using this category will keep the name as text.</p>
                <div className="flex gap-3">
                  <button type="button" onClick={handleDeleteConfirm} disabled={formLoading} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition disabled:opacity-50">
                    {formLoading ? "Deleting..." : "Delete"}
                  </button>
                  <button type="button" onClick={() => setDeleteConfirm(null)} disabled={formLoading} className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 transition">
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

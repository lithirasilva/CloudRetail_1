import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Users } from "lucide-react";
import AdminRoute from "../components/AdminRoute";
import AdminLayout from "../components/AdminLayout";
import { getUsers } from "../services/adminService";
import { TableRowSkeleton } from "../components/LoadingSkeleton";
import { useToast } from "../hooks/useToast";
import { useAuth } from "../context/AuthContext";

export default function CustomerManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { error } = useToast();
  const { isAuthenticated, isAdmin, loading: authLoading } = useAuth();

  useEffect(() => {
    if (!authLoading && isAuthenticated && isAdmin) {
      getUsers()
        .then((data) => {
          console.log("Users loaded:", data);
          setUsers(Array.isArray(data) ? data : []);
        })
        .catch((err) => {
          console.error("Failed to load users:", err);
          setUsers([]);
          const msg = err.response?.data?.message || err.message || "Failed to load users. Ensure you are an admin and backend supports /auth/admin/users.";
          error(msg);
        })
        .finally(() => setLoading(false));
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, isAdmin, error]);

  return (
    <AdminRoute>
      <AdminLayout>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-6"
        >
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Customers</h1>
            <p className="text-slate-500 text-sm">
              Users registered via auth service (DB). Cognito users are managed in AWS Console.
            </p>
          </div>
          <div className="bg-white rounded-2xl shadow-card overflow-hidden">
            {loading ? (
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      ID
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Username
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Created
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3].map((i) => (
                    <TableRowSkeleton key={i} cols={3} />
                  ))}
                </tbody>
              </table>
            ) : users.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center text-center">
                <Users className="w-12 h-12 text-slate-300 mb-4" />
                <p className="text-slate-500">
                  No users in database, or admin list unavailable.
                </p>
                <p className="text-slate-400 text-sm mt-2">
                  Frontend sign-ups use AWS Cognito; DB users are for legacy login.
                </p>
              </div>
            ) : (
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      ID
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Username
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-slate-600">
                      Created
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr
                      key={u.id}
                      className="border-b border-slate-50 hover:bg-slate-50/50 transition"
                    >
                      <td className="px-4 py-3 text-slate-600">{u.id}</td>
                      <td className="px-4 py-3 font-medium text-slate-800">
                        {u.username}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {u.createdAt
                          ? new Date(u.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </motion.div>
      </AdminLayout>
    </AdminRoute>
  );
}

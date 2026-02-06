import React from "react";
import { Link, useLocation } from "react-router-dom";
import { LayoutDashboard, Package, PackageCheck, Users, FolderTree } from "lucide-react";

const navItems = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/categories", label: "Categories", icon: FolderTree },
  { to: "/admin/orders", label: "Orders", icon: PackageCheck },
  { to: "/admin/customers", label: "Customers", icon: Users },
];

export default function AdminLayout({ children }) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed left-0 top-0 bottom-0 w-56 bg-white border-r border-slate-200 shadow-card z-30">
        <div className="p-4 border-b border-slate-100">
          <Link to="/admin" className="font-bold text-slate-800">
            Admin
          </Link>
        </div>
        <nav className="p-2 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to || (to !== "/admin" && location.pathname.startsWith(to));
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl font-medium transition ${
                  active ? "bg-primary-50 text-primary-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="w-5 h-5" />
                {label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <main className="ml-56 p-6">{children}</main>
    </div>
  );
}

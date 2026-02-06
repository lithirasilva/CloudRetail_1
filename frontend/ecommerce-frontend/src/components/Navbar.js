import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingCart,
  User,
  LogOut,
  LayoutDashboard,
  Package,
  ChevronDown,
  Menu,
  X,
  Search,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

const CATEGORY_LINKS = [
  { name: "Electronics", slug: "Electronics" },
  { name: "Home & Kitchen", slug: "Home & Kitchen" },
  { name: "Clothing", slug: "Clothing" },
  { name: "Books", slug: "Books" },
  { name: "Sports & Outdoors", slug: "Sports & Outdoors" },
  { name: "Beauty", slug: "Beauty" },
  { name: "Grocery", slug: "Grocery" },
  { name: "Toys & Games", slug: "Toys & Games" },
  { name: "Pet Supplies", slug: "Pet Supplies" },
  { name: "Baby & Kids", slug: "Baby & Kids" },
];

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout } = useAuth();
  const { totalItems } = useCart();
  const [userOpen, setUserOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryOpen, setCategoryOpen] = useState(false);
  const dropdownRef = useRef(null);
  const categoryRef = useRef(null);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
    else navigate("/products");
  };

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setUserOpen(false);
      if (categoryRef.current && !categoryRef.current.contains(e.target)) setCategoryOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    setUserOpen(false);
    logout();
    navigate("/");
  };

  const navLinks = (
    <>
      <Link
        to="/"
        className="text-slate-600 hover:text-slate-900 transition font-medium"
      >
        Home
      </Link>
      <Link
        to="/products"
        className="text-slate-600 hover:text-slate-900 transition font-medium"
      >
        Products
      </Link>
      {isAuthenticated ? (
        <>
          <Link
            to="/cart"
            className="relative inline-flex items-center text-slate-600 hover:text-slate-900 transition font-medium"
          >
            <ShoppingCart className="w-5 h-5" />
            {totalItems > 0 && (
              <span className="absolute -top-2 -right-2 bg-primary-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {totalItems > 99 ? "99+" : totalItems}
              </span>
            )}
          </Link>
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setUserOpen(!userOpen)}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 transition font-medium"
            >
              <User className="w-5 h-5" />
              <span className="hidden sm:inline truncate max-w-[120px]">
                {user?.email || user?.username}
              </span>
              <ChevronDown className="w-4 h-4" />
            </button>
            <AnimatePresence>
              {userOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-56 rounded-xl bg-white shadow-soft border border-slate-100 py-1 z-50"
                >
                  <Link
                    to="/account"
                    onClick={() => setUserOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-50 transition"
                  >
                    <User className="w-4 h-4" />
                    Account
                  </Link>
                  <Link
                    to="/orders"
                    onClick={() => setUserOpen(false)}
                    className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-50 transition"
                  >
                    <Package className="w-4 h-4" />
                    Orders
                  </Link>
                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setUserOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-50 transition"
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2 w-full px-4 py-2 text-left text-slate-700 hover:bg-slate-50 transition"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </>
      ) : (
        <>
          <Link
            to="/login"
            className="text-slate-600 hover:text-slate-900 transition font-medium"
          >
            Login
          </Link>
          <Link
            to="/register"
            className="text-slate-600 hover:text-slate-900 transition font-medium"
          >
            Register
          </Link>
          <Link
            to="/cart"
            className="relative inline-flex items-center text-slate-600 hover:text-slate-900 transition font-medium"
          >
            <ShoppingCart className="w-5 h-5" />
            {totalItems > 0 && (
              <span className="absolute -top-2 -right-2 bg-primary-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </Link>
        </>
      )}
    </>
  );

  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-100 shadow-card"
    >
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16 gap-4">
          <Link
            to="/"
            className="text-xl font-bold text-slate-800 hover:text-primary-600 transition shrink-0"
          >
            CloudRetail
          </Link>

          <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xl mx-4">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="search"
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-lg border border-slate-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 outline-none text-sm"
              />
            </div>
          </form>

          <div className="hidden md:block relative" ref={categoryRef}>
            <button
              type="button"
              onClick={() => setCategoryOpen(!categoryOpen)}
              className="px-3 py-2 text-slate-600 hover:text-slate-900 font-medium text-sm rounded-lg hover:bg-slate-50 transition"
            >
              Categories <ChevronDown className="inline w-4 h-4 ml-0.5" />
            </button>
            <AnimatePresence>
              {categoryOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="absolute left-0 mt-1 w-48 rounded-xl bg-white shadow-lg border border-slate-100 py-1 z-50"
                >
                  <Link to="/products" onClick={() => setCategoryOpen(false)} className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50">
                    All Products
                  </Link>
                  {CATEGORY_LINKS.map((c) => (
                    <Link
                      key={c.slug}
                      to={`/category/${encodeURIComponent(c.slug)}`}
                      onClick={() => setCategoryOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      {c.name}
                    </Link>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <nav className="hidden md:flex items-center gap-6">{navLinks}</nav>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2 text-slate-600"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden flex flex-col gap-4 py-4 border-t border-slate-100"
            >
              {navLinks}
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
}

import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Phone, MapPin } from "lucide-react";

export default function Footer() {
  return (
    <motion.footer
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="bg-slate-800 text-slate-300 mt-auto"
    >
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8">
          <div className="lg:col-span-2">
            <Link to="/" className="text-white font-semibold text-lg">
              CloudRetail
            </Link>
            <p className="mt-2 text-sm text-slate-400 max-w-xs">
              Your trusted e-commerce platform. Modern shopping with secure checkout and fast delivery.
            </p>
          </div>
          <div>
            <h4 className="text-white font-medium mb-3">Shop</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/products" className="hover:text-white transition">All Products</Link></li>
              <li><Link to="/cart" className="hover:text-white transition">Cart</Link></li>
              <li><Link to="/category/Electronics" className="hover:text-white transition">Electronics</Link></li>
              <li><Link to="/category/Clothing" className="hover:text-white transition">Clothing</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-medium mb-3">Account</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/account" className="hover:text-white transition">My Account</Link></li>
              <li><Link to="/orders" className="hover:text-white transition">Order History</Link></li>
              <li><Link to="/login" className="hover:text-white transition">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Register</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-medium mb-3">Support</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/help" className="hover:text-white transition">Help Centre</Link></li>
              <li><Link to="/contact" className="hover:text-white transition">Contact Us</Link></li>
              <li><Link to="/shipping" className="hover:text-white transition">Shipping Info</Link></li>
              <li><Link to="/returns" className="hover:text-white transition">Returns & Refunds</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-white font-medium mb-3">Legal & Policies</h4>
            <ul className="space-y-2 text-sm">
              <li><Link to="/privacy" className="hover:text-white transition">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white transition">Terms of Service</Link></li>
              <li><Link to="/cookies" className="hover:text-white transition">Cookie Policy</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-700 mt-8 pt-8">
          <h4 className="text-white font-medium mb-3">Contact</h4>
          <ul className="space-y-2 text-sm text-slate-400">
            <li className="flex items-center gap-2">
              <Mail className="w-4 h-4 shrink-0" />
              support@cloudretail.example.com
            </li>
            <li className="flex items-center gap-2">
              <Phone className="w-4 h-4 shrink-0" />
              +1 (800) 123-4567
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="w-4 h-4 shrink-0" />
              123 Commerce St, Cloud City
            </li>
          </ul>
        </div>
        <div className="border-t border-slate-700 mt-8 pt-8 text-center text-sm text-slate-500">
          © {new Date().getFullYear()} CloudRetail. All rights reserved.
        </div>
      </div>
    </motion.footer>
  );
}

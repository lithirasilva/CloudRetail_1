import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

const CONTENT = {
  help: {
    title: "Help Centre",
    body: "Find answers to common questions. For order support, use Contact Us. For returns, see Returns & Refunds.",
  },
  contact: {
    title: "Contact Us",
    body: "Email: support@cloudretail.example.com | Phone: +1 (800) 123-4567 | Address: 123 Commerce St, Cloud City. We respond within 24–48 hours.",
  },
  shipping: {
    title: "Shipping Information",
    body: "Standard delivery: 5–7 business days. Express: 2–3 business days. Free shipping on orders over $50. We ship to all regions.",
  },
  returns: {
    title: "Returns & Refunds",
    body: "30-day return policy. Items must be unused and in original packaging. Contact support to initiate a return. Refunds are processed within 5–10 business days.",
  },
  privacy: {
    title: "Privacy Policy",
    body: "We collect and use your data to process orders, improve our service, and comply with legal obligations. We do not sell your data. You can request access or deletion of your data by contacting us.",
  },
  terms: {
    title: "Terms of Service",
    body: "By using CloudRetail you agree to these terms. You must provide accurate information. We reserve the right to modify services. Disputes are subject to applicable law.",
  },
  cookies: {
    title: "Cookie Policy",
    body: "We use essential cookies for session and cart functionality. Analytics cookies help us improve the site. You can manage preferences in your browser.",
  },
};

export default function StaticPage({ slug = "help" }) {
  const page = CONTENT[slug] || CONTENT.help;
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-2xl mx-auto px-4 py-12"
    >
      <h1 className="text-3xl font-bold text-slate-800 mb-6">{page.title}</h1>
      <p className="text-slate-600 whitespace-pre-line">{page.body}</p>
      <Link to="/" className="inline-block mt-8 text-primary-600 font-medium hover:underline">
        Back to Home
      </Link>
    </motion.div>
  );
}

import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { getProducts } from "../services/productService";
import { useCart } from "../context/CartContext";
import { useToast } from "../hooks/useToast";
import { ProductCardSkeleton } from "../components/LoadingSkeleton";

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0 },
};

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();
  const { success } = useToast();

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  const featured = products.slice(0, 8);
  const recommended = products.length > 8 ? products.slice(8, 16) : products.slice(0, 4);
  // All categories that have products in seed (init.sql) – ensure each has items
  const categoryNav = [
    { name: "All Products", slug: "" },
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

  const handleAddToCart = (product) => {
    addToCart(product, 1);
    success("Added to cart");
  };

  return (
    <div>
      <section className="relative bg-gradient-to-br from-slate-50 to-slate-100 rounded-3xl mx-4 mt-4 mb-12 overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 py-20 md:py-28">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-2xl"
          >
            <p className="text-sm font-medium text-primary-600 mb-2">
              Welcome to CloudRetail
            </p>
            <h1 className="text-4xl md:text-5xl font-bold text-slate-800 mb-4 leading-tight">
              Modern shopping, minimal design
            </h1>
            <p className="text-lg text-slate-600 mb-8">
              Discover products with a clean, fast experience. Built for the cloud.
            </p>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition shadow-soft"
            >
              Shop now
              <ArrowRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 mb-16">
        <div className="flex flex-wrap gap-2 mb-8">
          {categoryNav.map((c) => (
            <Link
              key={c.slug || "all"}
              to={c.slug ? `/category/${encodeURIComponent(c.slug)}` : "/products"}
              className="px-4 py-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:border-primary-400 hover:text-primary-600 transition text-sm font-medium shadow-card"
            >
              {c.name}
            </Link>
          ))}
        </div>

        <h2 className="text-2xl font-bold text-slate-800 mb-6">Featured products</h2>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <motion.div
            variants={container}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {featured.map((product) => (
              <motion.div key={product.id} variants={item}>
                <div className="bg-white rounded-2xl shadow-card overflow-hidden group hover:shadow-soft transition">
                  <Link to={`/products/${product.id}`} className="block">
                    <div className="h-48 bg-slate-100 flex items-center justify-center text-slate-400 text-4xl font-light overflow-hidden">
                      {product.image_url ? (
                        <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                      ) : (
                        <span>{product.name?.charAt(0) || "?"}</span>
                      )}
                    </div>
                    <div className="p-4">
                      <h3 className="font-semibold text-slate-800 truncate">
                        {product.name}
                      </h3>
                      <p className="text-primary-600 font-bold mt-1">
                        ${Number(product.price).toFixed(2)}
                      </p>
                    </div>
                  </Link>
                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => handleAddToCart(product)}
                      className="w-full py-2 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition"
                    >
                      Add to cart
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}

        <div className="mt-10 text-center">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-primary-600 font-medium hover:underline"
          >
            View all products
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {recommended.length > 0 && (
          <>
            <h2 className="text-2xl font-bold text-slate-800 mb-6 mt-16">Recommended for you</h2>
            <motion.div
              variants={container}
              initial="hidden"
              animate="show"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              {recommended.map((product) => (
                <motion.div key={product.id} variants={item}>
                  <div className="bg-white rounded-2xl shadow-card overflow-hidden group hover:shadow-soft transition">
                    <Link to={`/products/${product.id}`} className="block">
                      <div className="h-48 bg-slate-100 flex items-center justify-center text-slate-400 text-4xl font-light overflow-hidden">
                        {product.image_url ? (
                          <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
                        ) : (
                          <span>{product.name?.charAt(0) || "?"}</span>
                        )}
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold text-slate-800 truncate">{product.name}</h3>
                        <p className="text-primary-600 font-bold mt-1">${Number(product.price).toFixed(2)}</p>
                      </div>
                    </Link>
                    <div className="px-4 pb-4">
                      <button
                        type="button"
                        onClick={() => handleAddToCart(product)}
                        disabled={product.stock != null && parseInt(product.stock, 10) === 0}
                        className="w-full py-2 rounded-xl border border-slate-200 text-slate-700 font-medium hover:bg-slate-50 transition"
                      >
                        Add to cart
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </>
        )}
      </section>
    </div>
  );
}

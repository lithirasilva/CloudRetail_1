import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Search, Package } from "lucide-react";
import { getProducts } from "../services/productService";
import { useCart } from "../context/CartContext";
import { useToast } from "../hooks/useToast";
import { ProductGridSkeleton } from "../components/LoadingSkeleton";
import { EmptyState } from "../components/EmptyState";

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("default");
  const { addToCart } = useCart();
  const { success } = useToast();

  useEffect(() => {
    setLoadError(null);
    getProducts()
      .then((data) => {
        setProducts(Array.isArray(data) ? data : []);
        setLoadError(null);
      })
      .catch((err) => {
        console.error("Products load failed:", err?.message || err);
        setProducts([]);
        setLoadError(err?.message || "Request failed");
      })
      .finally(() => setLoading(false));
  }, []);

  const filtered = products
    .filter(
      (p) =>
        !search ||
        (p.name && p.name.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      if (sort === "price-asc") return (a.price || 0) - (b.price || 0);
      if (sort === "price-desc") return (b.price || 0) - (a.price || 0);
      if (sort === "name") return (a.name || "").localeCompare(b.name || "");
      return 0;
    });

  const handleAddToCart = (product) => {
    addToCart(product, 1);
    success("Added to cart");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-bold text-slate-800 mb-2">Our Products</h1>
        <p className="text-slate-500">Browse and add to cart</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="flex flex-col sm:flex-row gap-4 mb-8"
      >
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 outline-none transition"
          />
        </div>
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:border-primary-500 outline-none transition"
        >
          <option value="default">Default</option>
          <option value="name">Name A–Z</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
      </motion.div>

      {loading ? (
        <ProductGridSkeleton count={8} />
      ) : loadError ? (
        <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
          <div className="w-20 h-20 rounded-full bg-amber-100 flex items-center justify-center mb-4">
            <Package className="w-10 h-10 text-amber-600" />
          </div>
          <h3 className="text-lg font-semibold text-slate-800 mb-1">Could not load products</h3>
          <p className="text-slate-500 mb-2 max-w-md">
            The API may be down. From repo root run: <code className="bg-slate-100 px-1.5 py-0.5 rounded text-sm">docker compose up -d</code>
          </p>
          <p className="text-slate-400 text-sm">Error: {loadError}</p>
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No products found"
          message={search ? "Try a different search." : "No products available."}
        />
      ) : (
        <motion.div
          initial="hidden"
          animate="show"
          variants={{
            hidden: {},
            show: { transition: { staggerChildren: 0.05 } },
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
        >
          {filtered.map((product) => (
            <motion.div
              key={product.id}
              variants={{
                hidden: { opacity: 0, y: 16 },
                show: { opacity: 1, y: 0 },
              }}
              className="bg-white rounded-2xl shadow-card overflow-hidden hover:shadow-soft transition"
            >
              <Link to={`/products/${product.id}`}>
                <div className="h-48 bg-slate-100 flex items-center justify-center text-slate-400 text-4xl font-light overflow-hidden">
                  {product.image_url ? (
                    <img 
                      src={product.image_url} 
                      alt={product.name} 
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }}
                    />
                  ) : null}
                  <span className={product.image_url ? 'hidden' : 'flex'}>{product.name?.charAt(0) || "?"}</span>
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
                  className="w-full py-2 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition"
                >
                  Add to cart
                </button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </div>
  );
}

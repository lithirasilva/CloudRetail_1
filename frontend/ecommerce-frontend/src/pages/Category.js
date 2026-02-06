import React, { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { getProducts } from "../services/productService";
import { useCart } from "../context/CartContext";
import { useToast } from "../hooks/useToast";
import { ProductGridSkeleton } from "../components/LoadingSkeleton";
import { EmptyState } from "../components/EmptyState";

const SORT_OPTIONS = [
  { value: "default", label: "Default" },
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name A–Z" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
];

export default function Category() {
  const { category: categoryEncoded } = useParams();
  const categoryName = categoryEncoded ? decodeURIComponent(categoryEncoded) : "";
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState("default");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const { addToCart } = useCart();
  const { success } = useToast();

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch(() => setProducts([]))
      .finally(() => setLoading(false));
  }, []);

  const categories = [...new Set(products.map((p) => p.category).filter(Boolean))].sort();
  let filtered = products.filter((p) => {
    const matchCategory = !categoryName || (p.category && p.category.toLowerCase() === categoryName.toLowerCase());
    const matchFilter = !categoryFilter || (p.category && p.category === categoryFilter);
    const price = Number(p.price);
    const matchMin = !priceMin || price >= Number(priceMin);
    const matchMax = !priceMax || price <= Number(priceMax);
    const inStock = p.stock == null || parseInt(p.stock, 10) > 0;
    const matchStock = !inStockOnly || inStock;
    return matchCategory && matchFilter && matchMin && matchMax && matchStock;
  });

  filtered = [...filtered].sort((a, b) => {
    if (sort === "price-asc") return (a.price || 0) - (b.price || 0);
    if (sort === "price-desc") return (b.price || 0) - (a.price || 0);
    if (sort === "name") return (a.name || "").localeCompare(b.name || "");
    if (sort === "newest") return (b.id || 0) - (a.id || 0);
    return 0;
  });

  const handleAddToCart = (product) => {
    addToCart(product, 1);
    success("Added to cart");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <nav className="flex items-center gap-2 text-sm text-slate-500 mb-2">
          <Link to="/" className="hover:text-primary-600">Home</Link>
          <ChevronRight className="w-4 h-4" />
          <Link to="/products" className="hover:text-primary-600">Products</Link>
          {categoryName && (
            <>
              <ChevronRight className="w-4 h-4" />
              <span className="text-slate-800 font-medium">{categoryName}</span>
            </>
          )}
        </nav>
        <h1 className="text-2xl font-bold text-slate-800">
          {categoryName || "All categories"}
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          {loading ? "Loading..." : `${filtered.length} product(s)`}
        </p>
      </motion.div>

      <div className="flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-56 shrink-0 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Sort by</label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
          {!categoryName && (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Category</label>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm"
              >
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Price range</label>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                placeholder="Min"
                min="0"
                step="0.01"
                value={priceMin}
                onChange={(e) => setPriceMin(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
              <span className="text-slate-400">–</span>
              <input
                type="number"
                placeholder="Max"
                min="0"
                step="0.01"
                value={priceMax}
                onChange={(e) => setPriceMax(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={inStockOnly}
              onChange={(e) => setInStockOnly(e.target.checked)}
              className="rounded border-slate-300"
            />
            In stock only
          </label>
        </aside>

        <div className="flex-1 min-w-0">
      {loading ? (
        <ProductGridSkeleton count={8} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No products in this category"
          message="Try another category or browse all products."
          actionHref="/products"
        />
      ) : (
        <motion.div
          initial="hidden"
          animate="show"
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.04 } } }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 flex-1 min-w-0"
        >
          {filtered.map((product) => (
            <motion.div
              key={product.id}
              variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0 } }}
              className="bg-white rounded-2xl shadow-card overflow-hidden hover:shadow-soft transition"
            >
              <Link to={`/products/${product.id}`}>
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
                  className="w-full py-2 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition disabled:opacity-50"
                >
                  Add to cart
                </button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { getProductById, getProducts } from "../services/productService";
import { useCart } from "../context/CartContext";
import { useToast } from "../hooks/useToast";
import { Skeleton } from "../components/LoadingSkeleton";

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const { addToCart } = useCart();
  const { success } = useToast();

  useEffect(() => {
    getProductById(id)
      .then(setProduct)
      .catch(() => setProduct(null))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    getProducts().then(setAllProducts).catch(() => setAllProducts([]));
  }, []);

  useEffect(() => {
    if (product && product.stock != null) {
      const max = Math.max(0, parseInt(product.stock, 10));
      setQuantity((q) => (max === 0 ? 0 : Math.min(q, max)));
    }
  }, [product?.id, product?.stock]);

  const stock = product?.stock != null ? parseInt(product.stock, 10) : 99;
  const maxQty = Math.max(0, stock);
  const outOfStock = maxQty === 0;
  const discount = product?.discount_percent != null ? Math.min(100, Math.max(0, parseInt(product.discount_percent, 10))) : 0;
  const salePrice = discount > 0 && product ? Number(product.price) * (1 - discount / 100) : null;

  const handleAddToCart = () => {
    if (!product || outOfStock) return;
    const qty = Math.min(quantity, maxQty);
    if (qty < 1) return;
    addToCart(product, qty);
    success("Added to cart");
  };

  const handleBuyNow = () => {
    if (!product || outOfStock) return;
    const qty = Math.min(quantity, maxQty);
    if (qty < 1) return;
    addToCart(product, qty);
    navigate("/checkout");
  };

  const relatedProducts = (product && allProducts.length > 0)
    ? allProducts
        .filter((p) => p.id !== product.id && p.category && product.category && p.category.toLowerCase() === product.category.toLowerCase())
        .slice(0, 4)
    : [];
  const galleryImages = product?.image_url ? [product.image_url] : [];
  const galleryThumbs = galleryImages.length > 0 ? galleryImages : [0, 1, 2];

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Skeleton className="h-8 w-24 mb-8" />
        <div className="grid md:grid-cols-2 gap-8">
          <Skeleton className="h-80 w-full rounded-2xl" />
          <div className="space-y-4">
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-8 w-24" />
            <Skeleton className="h-20 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <p className="text-slate-500 mb-4">Product not found.</p>
        <Link to="/products" className="text-primary-600 font-medium hover:underline">
          Back to products
        </Link>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-4xl mx-auto px-4 py-8"
    >
      <Link
        to="/products"
        className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 mb-8 font-medium"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to products
      </Link>

      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <div className="bg-slate-100 rounded-2xl overflow-hidden mb-3 flex items-center justify-center text-6xl text-slate-400 font-light min-h-[320px]">
            {galleryImages[galleryIndex] ? (
              <img src={galleryImages[galleryIndex]} alt={product.name} className="w-full h-full object-contain" />
            ) : (
              <span>{product.name?.charAt(0) || "?"}</span>
            )}
          </div>
          <div className="flex gap-2">
            {galleryThumbs.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setGalleryIndex(i)}
                className={`w-14 h-14 rounded-xl border-2 flex items-center justify-center text-xl font-light transition shrink-0 ${
                  galleryIndex === i ? "border-primary-500 bg-primary-50 text-primary-700" : "border-slate-200 bg-slate-50 text-slate-400 hover:border-slate-300"
                }`}
              >
                {galleryImages[i] ? (
                  <img src={galleryImages[i]} alt="" className="w-full h-full object-cover rounded-lg" />
                ) : (
                  <span>{product.name?.charAt(0) || "?"}</span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h1 className="text-3xl font-bold text-slate-800 mb-2">{product.name}</h1>
          <div className="mb-6 flex items-center gap-3 flex-wrap">
            {salePrice != null ? (
              <>
                <span className="text-2xl font-bold text-primary-600">${salePrice.toFixed(2)}</span>
                <span className="text-lg text-slate-400 line-through">${Number(product.price).toFixed(2)}</span>
                <span className="text-sm font-medium text-red-600">Save {discount}%</span>
              </>
            ) : (
              <span className="text-2xl font-bold text-primary-600">${Number(product.price).toFixed(2)}</span>
            )}
          </div>
          <p className="text-slate-600 mb-6">
            {outOfStock ? (
              <span className="text-red-600 font-medium">Out of stock.</span>
            ) : (
              <>In stock ({maxQty} available). Add to cart to proceed to checkout.</>
            )}
          </p>

          <div className="flex items-center gap-4 mb-6">
            <label className="text-slate-600 font-medium">Quantity</label>
            <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={outOfStock}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                −
              </button>
              <span className="px-4 py-2 min-w-[3rem] text-center font-medium">
                {outOfStock ? 0 : Math.min(quantity, maxQty)}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                disabled={outOfStock}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                +
              </button>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={outOfStock}
              className="flex-1 py-3 rounded-xl border-2 border-slate-800 text-slate-800 font-medium hover:bg-slate-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {outOfStock ? "Out of stock" : "Add to cart"}
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={outOfStock}
              className="flex-1 py-3 rounded-xl bg-slate-800 text-white font-medium hover:bg-slate-700 transition shadow-soft disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Buy now
            </button>
          </div>
        </div>
      </div>

      {(product.description || product.category) && (
        <div className="mt-12 border-t border-slate-200 pt-8">
          <h2 className="text-xl font-bold text-slate-800 mb-4">Details</h2>
          {product.description && (
            <p className="text-slate-600 mb-6 whitespace-pre-wrap">{product.description}</p>
          )}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            {product.category && (
              <>
                <dt className="text-slate-500">Category</dt>
                <dd className="font-medium text-slate-800">
                  <Link to={`/category/${encodeURIComponent(product.category)}`} className="text-primary-600 hover:underline">{product.category}</Link>
                </dd>
              </>
            )}
            <dt className="text-slate-500">Availability</dt>
            <dd className="font-medium text-slate-800">{outOfStock ? "Out of stock" : `In stock (${maxQty} available)`}</dd>
            <dt className="text-slate-500">Price</dt>
            <dd className="font-medium text-slate-800">${Number(product.price).toFixed(2)}</dd>
          </dl>
        </div>
      )}

      {relatedProducts.length > 0 && (
        <div className="mt-12 border-t border-slate-200 pt-8">
          <h2 className="text-xl font-bold text-slate-800 mb-6">Related products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {relatedProducts.map((p) => (
              <Link
                key={p.id}
                to={`/products/${p.id}`}
                className="bg-white rounded-xl shadow-card overflow-hidden hover:shadow-soft transition block"
              >
                <div className="h-36 bg-slate-100 flex items-center justify-center text-3xl text-slate-400 font-light overflow-hidden">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="w-full h-full object-cover" />
                  ) : (
                    <span>{p.name?.charAt(0) || "?"}</span>
                  )}
                </div>
                <div className="p-3">
                  <h3 className="font-semibold text-slate-800 truncate text-sm">{p.name}</h3>
                  <p className="text-primary-600 font-bold text-sm mt-1">${Number(p.price).toFixed(2)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}

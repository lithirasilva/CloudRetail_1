const CART_KEY = "cloudretail_cart";

export function getStoredCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function setStoredCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
}

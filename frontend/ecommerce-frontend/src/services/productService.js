import { api } from "./api";

export async function getProducts(params = {}) {
  const { data } = await api.get("/products/products", {
    params: { ...params, _: Date.now() },
    headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
  });
  return Array.isArray(data) ? data : data?.items ?? [];
}

export async function getProductById(id) {
  const { data } = await api.get(`/products/products/${id}`, {
    params: { _: Date.now() },
    headers: { "Cache-Control": "no-cache", Pragma: "no-cache" },
  });
  return data;
}

export async function createProduct(payload) {
  const { data } = await api.post("/products/products", payload);
  return data;
}

export async function updateProduct(id, payload) {
  const { data } = await api.put(`/products/products/${id}`, payload);
  return data;
}

export async function deleteProduct(id) {
  await api.delete(`/products/products/${id}`);
}

export async function getCategories() {
  const { data } = await api.get("/products/categories");
  return Array.isArray(data) ? data : [];
}

export async function getCategoriesAdmin() {
  const { data } = await api.get("/products/categories/all");
  return Array.isArray(data) ? data : [];
}

export async function createCategory(payload) {
  const { data } = await api.post("/products/categories", payload);
  return data;
}

export async function updateCategory(id, payload) {
  const { data } = await api.put(`/products/categories/${id}`, payload);
  return data;
}

export async function deleteCategory(id) {
  await api.delete(`/products/categories/${id}`);
}

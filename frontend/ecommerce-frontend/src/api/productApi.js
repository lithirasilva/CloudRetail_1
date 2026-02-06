import { api } from "../services/api";

/**
 * GET /products/products - list all products
 */
export async function getProducts() {
  const { data } = await api.get("/products/products");
  return data;
}

/**
 * GET /products/products/:id - get product by id
 */
export async function getProductById(id) {
  const { data } = await api.get(`/products/products/${id}`);
  return data;
}

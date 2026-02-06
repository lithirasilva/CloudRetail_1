import { api } from "./api";

export async function getUsers() {
  const { data } = await api.get("/auth/admin/users");
  return Array.isArray(data) ? data : [];
}

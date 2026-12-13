
import { toFrontRole, toBackRole } from "../Utils/auth";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5211";

export const TOKEN_KEY = "authToken";

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

const getErrorMessage = (data, status) => {
  if (typeof data === "string" && data) return data;
  if (data?.errors) return Object.values(data.errors).flat().join(" ");
  if (data?.detail) return data.detail;
  if (data?.title) return data.title;
  if (status === 403) return "No tenés permisos para realizar esta acción.";
  if (status === 404) return "No se encontró el recurso solicitado.";
  return "Ocurrió un error inesperado. Intentá nuevamente.";
};

const parseBody = async (response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

export const apiFetch = async (path, { method = "GET", body, auth = true } = {}) => {
  const token = auth ? localStorage.getItem(TOKEN_KEY) : null;

  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("No se pudo conectar con el servidor.", 0);
  }

  const data = await parseBody(response);

  if (!response.ok) {
    if (response.status === 401 && token) {
      onUnauthorized();
      throw new ApiError("Tu sesión expiró. Volvé a iniciar sesión.", 401, data);
    }
    throw new ApiError(getErrorMessage(data, response.status), response.status, data);
  }

  return data;
};

export const authApi = {
  login: async (email, password) => {
    const data = await apiFetch("/auth/login", {
      method: "POST",
      body: { email, password },
      auth: false,
    });
    return data?.token ?? null;
  },
  register: (email, password) =>
    apiFetch("/auth/register", {
      method: "POST",
      body: { email, password },
      auth: false,
    }),
  forgotPassword: (email) =>
    apiFetch("/auth/forgot-password", {
      method: "POST",
      body: { email },
      auth: false,
    }),
  resetPassword: (email, token, newPassword) =>
    apiFetch("/auth/reset-password", {
      method: "POST",
      body: { email, token, newPassword },
      auth: false,
    }),
};

export const categoriesApi = {
  getAll: () => apiFetch("/categories"),
  create: (name) => apiFetch("/categories", { method: "POST", body: { name } }),
  update: (id, name) =>
    apiFetch(`/categories/${id}`, { method: "PUT", body: { name } }),
  remove: (id) => apiFetch(`/categories/${id}`, { method: "DELETE" }),
  setActive: (id, active) =>
    apiFetch(`/categories/${id}/${active ? "activate" : "desactivate"}`, {
      method: "PUT",
    }),
};

export const productsApi = {
  getAll: () => apiFetch("/products"),
  create: (product) => apiFetch("/products", { method: "POST", body: product }),
  update: (id, product) =>
    apiFetch(`/products/${id}`, { method: "PUT", body: product }),
  setActive: (id, active) =>
    apiFetch(`/products/${id}/${active ? "activate" : "desactivate"}`, {
      method: "PUT",
    }),
};

const normalizeOrder = (order) => ({
  ...order,
  user: order.clientEmail ? { email: order.clientEmail } : null,
  products: (order.orderDetails ?? []).map((detail) => ({
    id: detail.productId,
    name: detail.productName,
    image: detail.productImage,
    price: detail.unitPrice,
    quantity: detail.quantity,
  })),
});

const getOrders = async () => (await apiFetch("/orders")).map(normalizeOrder);

export const ordersApi = {
  getAll: getOrders,
  getMine: getOrders,
  create: (items) => apiFetch("/orders", { method: "POST", body: { items } }),
  updateStatus: (id, status) =>
    apiFetch(`/orders/${id}/status`, { method: "PUT", body: { status } }),
};

export const usersApi = {
  getAll: async () =>
    (await apiFetch("/users")).map((user) => ({
      ...user,
      role: toFrontRole(user.role),
    })),
  changeRole: (id, role) =>
    apiFetch(`/users/${id}/role`, {
      method: "PUT",
      body: { newRole: toBackRole(role) },
    }),
  setActive: (id, active) =>
    apiFetch(`/users/${id}/${active ? "activate" : "desactivate"}`, {
      method: "PUT",
    }),
  changePassword: (currentPassword, newPassword) =>
    apiFetch("/users/me/password", {
      method: "PUT",
      body: { currentPassword, newPassword },
    }),
};

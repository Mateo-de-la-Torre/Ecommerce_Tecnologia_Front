
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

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
  if (data?.message) return data.message;
  if (data?.errors) return Object.values(data.errors).flat().join(" ");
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
    const data = await apiFetch("/login", {
      method: "POST",
      body: { email, password },
      auth: false,
    });
    return typeof data === "string" ? data : data?.token;
  },
  register: (email, password) =>
    apiFetch("/register", {
      method: "POST",
      body: { email, password },
      auth: false,
    }),
};

export const productsApi = {
  getAll: () => apiFetch("/products", { auth: false }),
  create: (product) => apiFetch("/products", { method: "POST", body: product }),
  update: (id, product) =>
    apiFetch(`/products/${id}`, { method: "PUT", body: product }),
};

const normalizeOrder = (order) => ({
  ...order,
  status: order.status ?? "pending",
  products: (order.products ?? []).map((product) => ({
    ...product,
    quantity: product.quantity ?? product.order_items?.quantity ?? 1,
  })),
});

export const ordersApi = {
  getAll: async () => (await apiFetch("/order")).map(normalizeOrder),
  getMine: async () => (await apiFetch("/order/me")).map(normalizeOrder),
  create: (items) => apiFetch("/order", { method: "POST", body: { items } }),
  remove: (id) => apiFetch(`/order/${id}`, { method: "DELETE" }),
  updateStatus: (id, status) =>
    apiFetch(`/order/${id}`, { method: "PUT", body: { status } }),
};

export const usersApi = {
  getAll: () => apiFetch("/user"),
  update: (id, user) => apiFetch(`/user/${id}`, { method: "PUT", body: user }),
};

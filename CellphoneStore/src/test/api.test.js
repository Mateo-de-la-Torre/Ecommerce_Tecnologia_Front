import { describe, test, expect, beforeEach, vi } from "vitest";
import {
  apiFetch,
  authApi,
  setUnauthorizedHandler,
  TOKEN_KEY,
} from "../components/Services/api";

const mockResponse = (status, body) => {
  globalThis.fetch = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    text: () =>
      Promise.resolve(
        body === undefined
          ? ""
          : typeof body === "string"
            ? body
            : JSON.stringify(body),
      ),
  });
};

describe("api.js", () => {
  beforeEach(() => {
    localStorage.clear();
    setUnauthorizedHandler(() => {});
  });

  test("manda el token guardado en el header Authorization", async () => {
    localStorage.setItem(TOKEN_KEY, "abc.def.ghi");
    mockResponse(200, []);
    await apiFetch("/order");
    const [url, options] = fetch.mock.calls[0];
    expect(url).toMatch(/^http:\/\/localhost:\d+\/order$/);
    expect(options.headers.Authorization).toBe("Bearer abc.def.ghi");
  });

  test("las rutas públicas no mandan el token", async () => {
    localStorage.setItem(TOKEN_KEY, "abc.def.ghi");
    mockResponse(200, []);
    await apiFetch("/products", { auth: false });
    expect(fetch.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  test("lee errores de validación de ASP.NET (ProblemDetails)", async () => {
    mockResponse(400, {
      title: "One or more validation errors occurred.",
      errors: { Email: ["El email no es válido"] },
    });
    await expect(apiFetch("/register", { method: "POST", body: {} })).rejects.toThrow(
      "El email no es válido",
    );
  });

  test("con token, un 401 cierra la sesión", async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    localStorage.setItem(TOKEN_KEY, "vencido");
    mockResponse(401, { message: "Token inválido" });

    await expect(apiFetch("/order")).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  test("un 401 en el login (credenciales incorrectas) NO cierra sesión", async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    mockResponse(401, { status: 401, title: "No autorizado", detail: "Credenciales inválidas." });

    await expect(authApi.login("a@b.com", "x")).rejects.toThrow("Credenciales inválidas.");
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  test("login y registro usan las rutas /auth del back en C#", async () => {
    mockResponse(200, { token: "tok.en.3", expiresAt: "2026-12-01T00:00:00Z", email: "a@b.com", role: "Client" });
    await authApi.register("a@b.com", "Clave123");
    expect(fetch.mock.calls[0][0]).toMatch(/\/auth\/register$/);

    mockResponse(200, { token: "tok.en.4" });
    await authApi.login("a@b.com", "x");
    expect(fetch.mock.calls[0][0]).toMatch(/\/auth\/login$/);
  });

  test("login devuelve el token de la respuesta del back", async () => {
    mockResponse(200, { token: "tok.en.2", expiresAt: "2026-12-01T00:00:00Z", email: "a@b.com", role: "Client" });
    expect(await authApi.login("a@b.com", "x")).toBe("tok.en.2");
  });

  test("lee el mensaje de los errores del back en C# ({ detail })", async () => {
    mockResponse(404, {
      type: "Not Found",
      title: "Recurso no encontrado",
      status: 404,
      detail: "No se encontró el producto con ID 99.",
    });
    await expect(apiFetch("/products/99")).rejects.toMatchObject({
      status: 404,
      message: "No se encontró el producto con ID 99.",
    });
  });

  test("si el back está caído, avisa que no se pudo conectar", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    await expect(apiFetch("/products")).rejects.toMatchObject({
      status: 0,
      message: "No se pudo conectar con el servidor.",
    });
  });
});

describe("usersApi", () => {
  test("traduce los roles de C# al listar y al cambiar el rol", async () => {
    const { usersApi } = await import("../components/Services/api");
    localStorage.setItem(TOKEN_KEY, "tok");

    mockResponse(200, [
      { id: 1, email: "s@test.com", active: true, role: "Superadmin" },
      { id: 2, email: "c@test.com", active: true, role: "Client" },
    ]);
    const users = await usersApi.getAll();
    expect(fetch.mock.calls[0][0]).toMatch(/[/]users$/);
    expect(users.map((u) => u.role)).toEqual(["super-admin", "user"]);

    mockResponse(204);
    await usersApi.changeRole(2, "admin");
    expect(fetch.mock.calls[0][0]).toMatch(/[/]users[/]2[/]role$/);
    expect(fetch.mock.calls[0][1]).toMatchObject({ method: "PUT", body: JSON.stringify({ newRole: "Admin" }) });

    mockResponse(204);
    await usersApi.setActive(2, false);
    expect(fetch.mock.calls[0][0]).toMatch(/[/]users[/]2[/]desactivate$/);

    mockResponse(204);
    await usersApi.setActive(2, true);
    expect(fetch.mock.calls[0][0]).toMatch(/[/]users[/]2[/]activate$/);
  });
});

describe("ordersApi", () => {
  test("adapta las órdenes del back en C# (orderDetails, clientEmail, status y fecha)", async () => {
    const { ordersApi } = await import("../components/Services/api");
    localStorage.setItem(TOKEN_KEY, "tok");
    mockResponse(200, [
      {
        id: 4,
        clientId: 2,
        clientEmail: "c@test.com",
        total: 76000,
        status: "shipped",
        createdAt: "2026-11-20T15:00:00Z",
        orderDetails: [
          { id: 1, orderId: 4, productId: 5, productName: "Funda", productImage: "/f.webp", quantity: 2, unitPrice: 38000 },
        ],
      },
    ]);
    const [order] = await ordersApi.getAll();
    expect(fetch.mock.calls[0][0]).toMatch(/\/orders$/);
    expect(order).toMatchObject({
      id: 4,
      status: "shipped",
      createdAt: "2026-11-20T15:00:00Z",
      user: { email: "c@test.com" },
      products: [{ id: 5, name: "Funda", image: "/f.webp", price: 38000, quantity: 2 }],
    });
  });

  test("crea, cambia el estado y elimina con las rutas de /orders", async () => {
    const { ordersApi } = await import("../components/Services/api");
    localStorage.setItem(TOKEN_KEY, "tok");

    mockResponse(201, { id: 9 });
    await ordersApi.create([{ productId: 5, quantity: 1 }]);
    expect(fetch.mock.calls[0][0]).toMatch(/\/orders$/);
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ items: [{ productId: 5, quantity: 1 }] });

    mockResponse(200, { id: 9, status: "delivered" });
    await ordersApi.updateStatus(9, "delivered");
    expect(fetch.mock.calls[0][0]).toMatch(/\/orders\/9\/status$/);
    expect(fetch.mock.calls[0][1]).toMatchObject({ method: "PUT", body: JSON.stringify({ status: "delivered" }) });
    expect(ordersApi.remove).toBeUndefined();
  });

  test("getMine pide las órdenes del usuario logueado a /orders con el token", async () => {
    const { ordersApi } = await import("../components/Services/api");
    localStorage.setItem(TOKEN_KEY, "tok");
    mockResponse(200, [
      { id: 3, clientId: 1, status: "pending", orderDetails: [{ productId: 5, quantity: 2, unitPrice: 10 }] },
      { id: 4, clientId: 1, status: "shipped" },
    ]);
    const orders = await ordersApi.getMine();
    const [url, options] = fetch.mock.calls[0];
    expect(url).toMatch(/\/orders$/);
    expect(options.headers.Authorization).toBe("Bearer tok");
    expect(orders[0]).toMatchObject({ status: "pending", user: null, products: [{ id: 5, quantity: 2, price: 10 }] });
    expect(orders[1].products).toEqual([]);
  });
});

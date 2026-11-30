import { render, screen, fireEvent, within } from "@testing-library/react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import { MemoryRouter, Routes, Route, useLocation } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { CartContext } from "../components/Cart/CartContext";
import MyOrders from "../components/MyOrders/MyOrders";
import Header from "../components/Header/Header";
import CheckoutConfirmation from "../components/Cart/CheckoutConfirmation";
import { ProtectedRoute } from "../components/ProtectedRoute/ProtectedRoute";

vi.mock("../components/Notification/Notification", () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}));

vi.mock("../components/Services/api", () => ({
  ordersApi: { getMine: vi.fn(), create: vi.fn() },
}));

import { ordersApi } from "../components/Services/api";

const ORDERS = [
  {
    id: 12,
    total: "945000.00",
    status: "shipped",
    createdAt: "2026-10-20T15:00:00.000Z",
    products: [
      { id: 2, name: "iPhone 15", price: 900000, image: "/b.webp", quantity: 1 },
      { id: 5, name: "Funda", price: 22500, image: "/f.webp", quantity: 2 },
    ],
  },
  {
    id: 7,
    total: "38000.00",
    status: "cancelled",
    createdAt: "2026-10-01T10:00:00.000Z",
    products: [{ id: 1, name: "Redmi Buds 6", price: 38000, image: "/r.webp", quantity: 1 }],
  },
];

const ShowPath = () => {
  const location = useLocation();
  return <p data-testid="path">{location.pathname}|{location.state?.from ?? ""}</p>;
};

const renderMyOrders = (user = { id: 3, role: "user", email: "c@test.com" }) =>
  render(
    <AuthenticationContext value={{ user, isAuthenticated: Boolean(user), token: user ? "tok" : null }}>
      <MemoryRouter initialEntries={["/my-orders"]}>
        <Routes>
          <Route
            path="/my-orders"
            element={
              <ProtectedRoute allowedRoles={["user"]}>
                <MyOrders />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<ShowPath />} />
        </Routes>
      </MemoryRouter>
    </AuthenticationContext>,
  );

beforeEach(() => vi.clearAllMocks());

describe("Mis pedidos", () => {
  test("lista los pedidos con número, estado, artículos y total", async () => {
    ordersApi.getMine.mockResolvedValue(ORDERS);
    renderMyOrders();

    const titles = await screen.findAllByRole("heading", { name: /Pedido #/ });
    expect(titles.map((t) => t.textContent)).toEqual(["Pedido #12", "Pedido #7"]);
    expect(screen.getByText("Enviado", { selector: ".badge" })).toBeTruthy();
    expect(screen.getByText("Cancelado", { selector: ".badge" })).toBeTruthy();
    expect(screen.getAllByText("$945.000").length).toBeGreaterThan(0);
    expect(screen.getByText(/3 artículos/)).toBeTruthy();
    expect(screen.getByText(/1 artículo$/)).toBeTruthy();
  });

  test("la línea de avance marca hasta el estado actual", async () => {
    ordersApi.getMine.mockResolvedValue([ORDERS[0]]);
    renderMyOrders();

    const steps = within(await screen.findByRole("list", { name: "Avance del pedido" })).getAllByRole("listitem");
    expect(steps.map((s) => s.textContent)).toEqual(["Pendiente", "Enviado", "Entregado"]);
    expect(steps.map((s) => s.classList.contains("done"))).toEqual([true, true, false]);
    expect(steps[1].getAttribute("aria-current")).toBe("step");
  });

  test("un pedido cancelado lo avisa en lugar de la línea de avance", async () => {
    ordersApi.getMine.mockResolvedValue([ORDERS[1]]);
    renderMyOrders();

    expect(await screen.findByText("Este pedido fue cancelado.")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Avance del pedido" })).toBeNull();
  });

  test("'Ver detalle' muestra productos y cantidades, con link al producto", async () => {
    ordersApi.getMine.mockResolvedValue([ORDERS[0]]);
    renderMyOrders();

    fireEvent.click(await screen.findByRole("button", { name: "Ver detalle" }));
    expect(screen.getByText("Cantidad: 2")).toBeTruthy();
    expect(screen.getByText("Total pagado: $945.000")).toBeTruthy();

    fireEvent.click(screen.getByRole("link", { name: "iPhone 15" }));
    expect(screen.getByTestId("path").textContent).toBe("/products/2|");
  });

  test("sin pedidos, invita a ver productos", async () => {
    ordersApi.getMine.mockResolvedValue([]);
    renderMyOrders();
    expect(await screen.findByText("Todavía no hiciste compras.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ver productos" }).getAttribute("href")).toBe("/products");
  });

  test("si el back falla, permite reintentar", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    ordersApi.getMine.mockRejectedValueOnce(new Error("caído")).mockResolvedValueOnce(ORDERS);
    renderMyOrders();

    fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Pedido #12")).toBeTruthy();
    expect(ordersApi.getMine).toHaveBeenCalledTimes(2);
  });

  test("un visitante va al login y vuelve a Mis pedidos", () => {
    renderMyOrders(null);
    expect(screen.getByTestId("path").textContent).toBe("/login|/my-orders");
    expect(ordersApi.getMine).not.toHaveBeenCalled();
  });

  test("un admin no entra a Mis pedidos", () => {
    renderMyOrders({ id: 1, role: "admin", email: "a@a.com" });
    expect(screen.getByTestId("path").textContent).toBe("/home|");
  });
});

describe("Accesos a Mis pedidos", () => {
  const renderHeader = (user) =>
    render(
      <AuthenticationContext value={{ user, isAuthenticated: Boolean(user), handleUserLogout: vi.fn() }}>
        <CartContext.Provider value={{ itemCount: 0 }}>
          <MemoryRouter initialEntries={["/home"]}>
            <Header />
          </MemoryRouter>
        </CartContext.Provider>
      </AuthenticationContext>,
    );

  test("el menú del perfil muestra 'Mis pedidos' solo a clientes", async () => {
    const { unmount } = renderHeader({ id: 3, role: "user", email: "cliente@test.com" });
    fireEvent.click(screen.getByRole("button", { name: "Cliente" }));
    expect((await screen.findByText("Mis pedidos")).getAttribute("href")).toBe("/my-orders");
    unmount();

    renderHeader({ id: 1, role: "admin", email: "admin1@cellphone.com" });
    fireEvent.click(screen.getByRole("button", { name: "Admin1" }));
    expect(await screen.findByText("Salir")).toBeTruthy();
    expect(screen.queryByText("Mis pedidos")).toBeNull();
  });

  test("después de comprar aparece 'Ver mis pedidos'", async () => {
    ordersApi.create.mockResolvedValue({ id: 15, total: "100.00" });
    render(
      <AuthenticationContext value={{ token: "tok", user: { id: 3, role: "user" } }}>
        <CartContext.Provider
          value={{ cartItems: [{ id: 1, name: "A", price: 100, quantity: 1 }], itemCount: 1, totalPrice: 100, clearCart: vi.fn() }}
        >
          <MemoryRouter initialEntries={["/cart/checkout"]}>
            <Routes>
              <Route path="/cart/checkout" element={<CheckoutConfirmation />} />
              <Route path="*" element={<ShowPath />} />
            </Routes>
          </MemoryRouter>
        </CartContext.Provider>
      </AuthenticationContext>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Confirmar compra" }));
    fireEvent.click(await screen.findByRole("button", { name: "Ver mis pedidos" }));
    expect(screen.getByTestId("path").textContent).toBe("/my-orders|");
  });
});

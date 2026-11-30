import { render, screen, fireEvent } from "@testing-library/react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import { MemoryRouter, Routes, Route, useLocation } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { CartContext } from "../components/Cart/CartContext";
import CheckoutConfirmation from "../components/Cart/CheckoutConfirmation";
import ProductDetail from "../components/ProductDetail/ProductDetail";

vi.mock("../components/Notification/Notification", () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}));

vi.mock("../components/Services/api", () => ({
  ordersApi: { create: vi.fn() },
}));

import { ordersApi } from "../components/Services/api";

const PRODUCTS = [
  { id: 2, name: "iPhone 15", categoryId: 1, price: 900000, active: true, stock: 2, image: "/b.webp" },
  { id: 5, name: "Funda", categoryId: 2, price: 5000, active: true, stock: 0, image: "/f.webp" },
];

const cart = {
  cartItems: [{ id: 9, name: "Cargador", price: 1000, quantity: 3 }],
  itemCount: 3,
  totalPrice: 3000,
  clearCart: vi.fn(),
  addToCart: vi.fn(),
  getMaxQuantity: (p) => p.stock,
};

const ShowLocation = () => {
  const location = useLocation();
  return (
    <p data-testid="location">
      {location.pathname + location.search}|{location.state?.from ?? ""}
    </p>
  );
};

const renderAt = (path, { token = "tok", user = { id: 3, role: "user" }, status = "ready" } = {}) =>
  render(
    <AuthenticationContext value={{ token, user }}>
      <CartContext.Provider value={cart}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route
              path="/cart/checkout"
              element={<CheckoutConfirmation productList={PRODUCTS} status={status} />}
            />
            <Route path="/products/:id" element={<ProductDetail productList={PRODUCTS} />} />
            <Route path="*" element={<ShowLocation />} />
          </Routes>
        </MemoryRouter>
      </CartContext.Provider>
    </AuthenticationContext>,
  );

beforeEach(() => vi.clearAllMocks());

describe("Comprar ahora", () => {
  test("el detalle tiene 'Comprar ahora' junto a 'Agregar al carrito' y lleva al checkout", () => {
    renderAt("/products/2");
    expect(screen.getByRole("button", { name: "Agregar al carrito" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Comprar ahora" }));
    expect(screen.getByText("iPhone 15")).toBeTruthy();
    expect(screen.queryByText("Cargador")).toBeNull();
  });

  test("sin stock, 'Comprar ahora' queda deshabilitado", () => {
    renderAt("/products/5");
    expect(screen.getByRole("button", { name: "Comprar ahora" }).disabled).toBe(true);
  });

  test("el checkout compra solo ese producto y no vacía el carrito", async () => {
    ordersApi.create.mockResolvedValue({ id: 12, total: "900000.00" });
    renderAt("/cart/checkout?product=2");

    expect(screen.getByText("Artículos totales: 1")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar compra" }));

    await screen.findByText(/Compra confirmada/);
    expect(ordersApi.create).toHaveBeenCalledWith([{ productId: 2, quantity: 1 }]);
    expect(cart.clearCart).not.toHaveBeenCalled();
  });

  test("el checkout normal sigue comprando el carrito y lo vacía", async () => {
    ordersApi.create.mockResolvedValue({ id: 13, total: "3000.00" });
    renderAt("/cart/checkout");

    fireEvent.click(screen.getByRole("button", { name: "Confirmar compra" }));
    await screen.findByText(/Compra confirmada/);
    expect(ordersApi.create).toHaveBeenCalledWith([{ productId: 9, quantity: 3 }]);
    expect(cart.clearCart).toHaveBeenCalled();
  });

  test("sin sesión, va al login y recuerda volver a la compra de ese producto", () => {
    renderAt("/cart/checkout?product=2", { token: null, user: null });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar compra" }));
    expect(screen.getByTestId("location").textContent).toBe("/login|/cart/checkout?product=2");
  });

  test("un producto inexistente o sin stock no se puede comprar", () => {
    const { unmount } = renderAt("/cart/checkout?product=9999");
    expect(screen.getByText(/Este producto no está disponible para comprar/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Confirmar compra" })).toBeNull();
    unmount();

    renderAt("/cart/checkout?product=5");
    expect(screen.queryByRole("button", { name: "Confirmar compra" })).toBeNull();
  });

  test("mientras cargan los productos muestra la carga", () => {
    renderAt("/cart/checkout?product=2", { status: "loading" });
    expect(screen.getByText("Cargando productos...")).toBeTruthy();
  });
});

import { render, screen, fireEvent } from "@testing-library/react";
import { describe, test, expect, vi } from "vitest";
import { MemoryRouter, Routes, Route, useLocation } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { CartContext } from "../components/Cart/CartContext";
import ProductDetail from "../components/ProductDetail/ProductDetail";
import ProductCard from "../components/ProductCard/ProductCard";

const DESCRIPTION =
  "Pantalla AMOLED de 6,1 pulgadas, cámara triple de 48 MP, batería para todo el día y carga rápida de 20 W. Incluye cable USB-C.";

const CATEGORIES = [
  { id: 1, name: "Celulares" },
  { id: 2, name: "Accesorios" },
];

const PRODUCTS = [
  { id: 2, name: "iPhone 15", categoryId: 1, price: 900000, active: true, stock: 2, image: "/b.webp", description: DESCRIPTION },
  { id: 5, name: "Funda", categoryId: 2, price: 5000, active: true, stock: 0, image: "/f.webp", description: "Funda de silicona" },
];

const ShowPath = () => <p data-testid="path">{useLocation().pathname}</p>;

const renderDetail = ({ path = "/products/2", user = null, status = "ready", onRetry, addToCart = vi.fn() } = {}) =>
  render(
    <AuthenticationContext value={{ user }}>
      <CartContext.Provider value={{ addToCart, getMaxQuantity: (p) => p.stock }}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route
              path="/products/:id"
              element={<ProductDetail productList={PRODUCTS} categories={CATEGORIES} status={status} onRetry={onRetry} />}
            />
            <Route path="*" element={<ShowPath />} />
          </Routes>
        </MemoryRouter>
      </CartContext.Provider>
    </AuthenticationContext>,
  );

describe("Detalle de producto", () => {
  test("muestra nombre, categoría, precio y la descripción completa", () => {
    renderDetail();
    expect(screen.getByRole("heading", { name: "iPhone 15" })).toBeTruthy();
    expect(screen.getByText("Celulares")).toBeTruthy();
    expect(screen.getByText("$900.000")).toBeTruthy();
    expect(screen.getByText(DESCRIPTION)).toBeTruthy();
    expect(screen.getByText("Stock disponible: 2")).toBeTruthy();
  });

  test("un id que no existe (o inactivo) muestra el aviso", () => {
    renderDetail({ path: "/products/9999" });
    expect(screen.getByText("No encontramos este producto.")).toBeTruthy();
    fireEvent.click(screen.getByRole("link", { name: "Ver todos los productos" }));
    expect(screen.getByTestId("path").textContent).toBe("/products");
  });

  test("muestra la carga y el error con reintento", () => {
    const { unmount } = renderDetail({ status: "loading" });
    expect(screen.getByText("Cargando productos...")).toBeTruthy();
    unmount();

    const retry = vi.fn();
    renderDetail({ status: "error", onRetry: retry });
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(retry).toHaveBeenCalled();
  });

  test("el cliente agrega al carrito y sin stock queda deshabilitado", () => {
    const addToCart = vi.fn();
    const { unmount } = renderDetail({ addToCart });
    fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
    expect(addToCart).toHaveBeenCalledWith(PRODUCTS[0]);
    unmount();

    renderDetail({ path: "/products/5" });
    expect(screen.getByRole("button", { name: "Sin stock" }).disabled).toBe(true);
  });

  test("un admin no ve el botón de compra", () => {
    renderDetail({ user: { id: 1, role: "admin" } });
    expect(screen.queryByRole("button", { name: "Agregar al carrito" })).toBeNull();
    expect(screen.getByText(/Modo administración/)).toBeTruthy();
  });

  test("'Volver a productos' lleva al catálogo", () => {
    renderDetail();
    fireEvent.click(screen.getByRole("link", { name: "← Volver a productos" }));
    expect(screen.getByTestId("path").textContent).toBe("/products");
  });
});

describe("Tarjeta de producto", () => {
  const renderCard = (addToCart = vi.fn()) =>
    render(
      <AuthenticationContext value={{ user: null }}>
        <CartContext.Provider value={{ addToCart, getMaxQuantity: (p) => p.stock }}>
          <MemoryRouter initialEntries={["/products"]}>
            <ProductCard product={PRODUCTS[0]} />
            <ShowPath />
          </MemoryRouter>
        </CartContext.Provider>
      </AuthenticationContext>,
    );

  test("tocar el nombre lleva al detalle", () => {
    renderCard();
    fireEvent.click(screen.getByRole("link", { name: "iPhone 15" }));
    expect(screen.getByTestId("path").textContent).toBe("/products/2");
  });

  test("'Agregar al carrito' agrega sin navegar", () => {
    const addToCart = vi.fn();
    renderCard(addToCart);
    fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
    expect(addToCart).toHaveBeenCalled();
    expect(screen.getByTestId("path").textContent).toBe("/products");
  });
});

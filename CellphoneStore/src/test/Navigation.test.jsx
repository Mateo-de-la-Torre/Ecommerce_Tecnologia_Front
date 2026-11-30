import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, test, expect, vi } from "vitest";
import { MemoryRouter, Routes, Route, useLocation } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { CartContext } from "../components/Cart/CartContext";
import Header from "../components/Header/Header";
import Footer from "../components/Footer/Footer";
import Products from "../components/Products/Products";
import Home from "../components/Home/Home";

const ShowPath = () => <p data-testid="path">{useLocation().pathname}</p>;

const renderWithRouter = (ui, { user = null, path = "/home" } = {}) =>
  render(
    <AuthenticationContext
      value={{ user, isAuthenticated: Boolean(user), handleUserLogout: vi.fn() }}
    >
      <CartContext.Provider value={{ itemCount: 0, addToCart: vi.fn(), getMaxQuantity: () => 1 }}>
        <MemoryRouter initialEntries={[path]}>
          {ui}
          <Routes>
            <Route path="*" element={<ShowPath />} />
          </Routes>
        </MemoryRouter>
      </CartContext.Provider>
    </AuthenticationContext>,
  );

describe("Navegación del Header y Footer", () => {
  test("los links navegan dentro de la app sin recargar", () => {
    renderWithRouter(<Header />);
    const click = fireEvent.click(screen.getByRole("link", { name: "Productos" }));
    expect(click).toBe(false);
    expect(screen.getByTestId("path").textContent).toBe("/products");
  });

  test("marca como activa la sección actual", () => {
    renderWithRouter(<Header />, { path: "/products" });
    expect(screen.getByRole("link", { name: "Productos" }).className).toContain("active");
    expect(screen.getByRole("link", { name: "Inicio" }).className).not.toContain("active");

    fireEvent.click(screen.getByRole("link", { name: "Inicio" }));
    expect(screen.getByRole("link", { name: "Inicio" }).className).toContain("active");
    expect(screen.getByRole("link", { name: "Productos" }).getAttribute("aria-current")).toBeNull();
  });

  test("al ir al login no queda marcado el último link tocado", () => {
    renderWithRouter(<Header />);
    fireEvent.click(screen.getByRole("link", { name: "Productos" }));
    fireEvent.click(screen.getByRole("link", { name: "Carrito" }));
    fireEvent.click(screen.getByRole("link", { name: "Iniciar sesión" }));

    expect(screen.getByTestId("path").textContent).toBe("/login");
    expect(screen.getByRole("link", { name: "Productos" }).className).not.toContain("active");
    expect(screen.getByRole("link", { name: "Carrito" }).className).not.toContain("active");
    expect(document.querySelector(".main-nav .nav-link.active")).toBeNull();
  });

  test("el menú móvil se cierra al tocar un link", async () => {
    renderWithRouter(<Header />);
    const toggle = screen.getByRole("button", { name: /toggle navigation/i });

    fireEvent.click(toggle);
    await waitFor(() => expect(toggle.className).not.toContain("collapsed"));

    fireEvent.click(screen.getByRole("link", { name: "Preguntas Frecuentes" }));
    await waitFor(() => expect(toggle.className).toContain("collapsed"));
    expect(screen.getByTestId("path").textContent).toBe("/faq");
  });

  test("el admin ve 'Órdenes' con tilde y navega a la sección", () => {
    renderWithRouter(<Header />, { user: { id: 1, email: "a@a.com", role: "admin" } });
    fireEvent.click(screen.getByRole("link", { name: "Órdenes" }));
    expect(screen.getByTestId("path").textContent).toBe("/orders");
  });

  test("el logo lleva al inicio", () => {
    renderWithRouter(<Header />, { path: "/faq" });
    fireEvent.click(screen.getByRole("link", { name: "TECHPRECISE" }));
    expect(screen.getByTestId("path").textContent).toBe("/home");
  });

  test("los links del footer navegan dentro de la app", () => {
    renderWithRouter(<Footer />);
    const click = fireEvent.click(screen.getByRole("link", { name: "Contacto" }));
    expect(click).toBe(false);
    expect(screen.getByTestId("path").textContent).toBe("/contact");
  });
});

describe("Estado de carga del catálogo", () => {
  test("muestra 'Cargando productos...' mientras carga", () => {
    renderWithRouter(<Products productList={[]} status="loading" />);
    expect(screen.getByRole("status").textContent).toContain("Cargando productos...");
    expect(screen.queryByLabelText("Buscar productos")).toBeNull();
  });

  test("si el back falla, muestra el error y permite reintentar", () => {
    const retry = vi.fn();
    renderWithRouter(<Products productList={[]} status="error" onRetry={retry} />);
    expect(screen.getByRole("alert").textContent).toContain("No pudimos cargar los productos");
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  test("sin productos activos avisa que no hay productos", () => {
    renderWithRouter(<Products productList={[]} status="ready" />);
    expect(screen.getByText("Todavía no hay productos disponibles.")).toBeTruthy();
  });

  test("el inicio también muestra el estado de carga en destacados", () => {
    renderWithRouter(<Home productList={[]} status="loading" />);
    expect(screen.getByText("Productos Destacados")).toBeTruthy();
    expect(screen.getByText("Cargando productos...")).toBeTruthy();
  });
});

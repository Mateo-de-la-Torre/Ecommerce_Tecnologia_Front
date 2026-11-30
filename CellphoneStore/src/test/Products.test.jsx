import { render, screen, fireEvent } from "@testing-library/react";
import { describe, test, expect, vi } from "vitest";
import { MemoryRouter } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { CartContext } from "../components/Cart/CartContext";
import Products from "../components/Products/Products";
import { filterProducts } from "../components/Utils/products";

const CATEGORIES = [
  { id: 1, name: "Celulares" },
  { id: 2, name: "Accesorios" },
];

const PRODUCTS = [
  { id: 1, name: "Audífonos Redmi Buds 8", categoryId: 2, price: 45000, active: true, stock: 4, image: "/a.webp" },
  { id: 2, name: "iPhone 15", categoryId: 1, price: 900000, active: true, stock: 2, image: "/b.webp" },
  { id: 3, name: "Samsung Galaxy A23", categoryId: 1, price: 300000, active: true, stock: 5, image: "/c.webp" },
];

const renderProducts = () =>
  render(
    <AuthenticationContext value={{ user: null }}>
      <CartContext.Provider value={{ addToCart: vi.fn(), getMaxQuantity: (p) => p.stock }}>
        <MemoryRouter>
          <Products productList={PRODUCTS} categories={CATEGORIES} />
        </MemoryRouter>
      </CartContext.Provider>
    </AuthenticationContext>,
  );

const cardTitles = () =>
  [...document.querySelectorAll(".product-card .card-title")].map((t) => t.textContent);

describe("Búsqueda en Productos (clientes)", () => {
  test("busca por nombre sin importar tildes ni mayúsculas", () => {
    renderProducts();
    fireEvent.change(screen.getByLabelText("Buscar productos"), { target: { value: "AUDIFONOS" } });
    expect(cardTitles()).toEqual(["Audífonos Redmi Buds 8"]);
    expect(screen.getByText("Mostrando 1 de 3 productos")).toBeTruthy();
  });

  test("filtra por categoría", () => {
    renderProducts();
    expect(screen.getByRole("option", { name: "Celulares" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Filtrar por categoría"), { target: { value: "1" } });
    expect(cardTitles()).toEqual(["iPhone 15", "Samsung Galaxy A23"]);
  });

  test("ordena por precio y por nombre", () => {
    renderProducts();
    const sort = screen.getByLabelText("Ordenar productos");

    fireEvent.change(sort, { target: { value: "price-asc" } });
    expect(cardTitles()).toEqual(["Audífonos Redmi Buds 8", "Samsung Galaxy A23", "iPhone 15"]);

    fireEvent.change(sort, { target: { value: "price-desc" } });
    expect(cardTitles()[0]).toBe("iPhone 15");

    fireEvent.change(sort, { target: { value: "name-asc" } });
    expect(cardTitles()).toEqual(["Audífonos Redmi Buds 8", "iPhone 15", "Samsung Galaxy A23"]);
  });

  test("sin resultados ofrece ver todos, y 'Limpiar filtros' restablece", () => {
    renderProducts();
    fireEvent.change(screen.getByLabelText("Buscar productos"), { target: { value: "notebook" } });
    expect(screen.getByText("No encontramos productos con esa búsqueda.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Ver todos los productos" }));
    expect(cardTitles()).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).toBeNull();
  });

  test("los clientes no ven el filtro de activos/inactivos", () => {
    renderProducts();
    expect(screen.queryByLabelText("Filtrar por estado")).toBeNull();
  });
});

describe("filterProducts", () => {
  test("solo el inventario busca por ID", () => {
    const ids = (list) => list.map((p) => p.id);
    expect(ids(filterProducts(PRODUCTS, { search: "2" }))).not.toContain(2);
    expect(ids(filterProducts(PRODUCTS, { search: "2" }, { matchId: true }))).toContain(2);
  });

  test("no modifica el orden de la lista original", () => {
    filterProducts(PRODUCTS, { sort: "price-desc" });
    expect(PRODUCTS[0].id).toBe(1);
  });
});

import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, test, expect, vi, afterEach } from "vitest";
import { MemoryRouter } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { CartContext } from "../components/Cart/CartContext";
import ProductCarousel from "../components/ProductCarousel/ProductCarousel";

const PRODUCTS = [1, 2, 3, 4, 5].map((id) => ({
  id,
  name: `Producto ${id}`,
  price: 1000 * id,
  stock: 3,
  active: true,
  image: `/p${id}.webp`,
}));

let width = 1200;
const listeners = new Set();

const setWidth = (value) => {
  width = value;
  act(() => listeners.forEach((listener) => listener()));
};

window.matchMedia = vi.fn((query) => ({
  get matches() {
    return width >= Number(query.match(/\d+/)[0]);
  },
  addEventListener: (_, listener) => listeners.add(listener),
  removeEventListener: (_, listener) => listeners.delete(listener),
}));

afterEach(() => {
  width = 1200;
  listeners.clear();
});

const renderCarousel = () =>
  render(
    <AuthenticationContext value={{ user: null }}>
      <CartContext.Provider value={{ addToCart: vi.fn(), getMaxQuantity: (p) => p.stock }}>
        <MemoryRouter>
          <ProductCarousel products={PRODUCTS} />
        </MemoryRouter>
      </CartContext.Provider>
    </AuthenticationContext>,
  );

const titles = () =>
  [...document.querySelectorAll(".product-card .card-title")].map((t) => t.textContent);

describe("Carrusel de destacados", () => {
  test.each([
    [1200, 3],
    [800, 2],
    [375, 1],
  ])("con %ipx de ancho muestra %i productos", (value, expected) => {
    width = value;
    renderCarousel();
    expect(titles()).toHaveLength(expected);
  });

  test("las flechas avanzan y retroceden, y se deshabilitan en los extremos", () => {
    width = 375;
    renderCarousel();
    const prev = screen.getByRole("button", { name: "Productos anteriores" });
    const next = screen.getByRole("button", { name: "Productos siguientes" });

    expect(prev.disabled).toBe(true);
    fireEvent.click(next);
    expect(titles()).toEqual(["Producto 2"]);

    [3, 4, 5].forEach(() => fireEvent.click(next));
    expect(titles()).toEqual(["Producto 5"]);
    expect(next.disabled).toBe(true);

    fireEvent.click(prev);
    expect(titles()).toEqual(["Producto 4"]);
  });

  test("al agrandar la pantalla se adapta sin quedar con huecos", () => {
    width = 375;
    renderCarousel();
    const next = screen.getByRole("button", { name: "Productos siguientes" });
    [1, 2, 3, 4].forEach(() => fireEvent.click(next));
    expect(titles()).toEqual(["Producto 5"]);

    setWidth(1200);
    expect(titles()).toEqual(["Producto 3", "Producto 4", "Producto 5"]);
    expect(next.disabled).toBe(true);
  });
});

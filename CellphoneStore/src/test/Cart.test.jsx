import { render, screen, fireEvent, act } from "@testing-library/react";
import { describe, test, expect, beforeEach, vi } from "vitest";
import { CartProvider } from "../components/Cart/ProviderCart";
import { useCart } from "../components/Cart/UseCart";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { MemoryRouter } from "react-router";
import ProductCard from "../components/ProductCard/ProductCard";

const products = [
  { id: 1, name: "Redmi Buds 6", price: 100, active: true, stock: 6 },
  { id: 2, name: "iPhone 15", price: 500, active: true, stock: 2 },
];

const CartView = () => {
  const { cartItems, addToCart } = useCart();
  return (
    <>
      <button onClick={() => addToCart(products[0])}>agregar buds</button>
      <button onClick={() => addToCart(products[1])}>agregar iphone</button>
      <p data-testid="cart">
        {cartItems.map((i) => `${i.name} x${i.quantity}`).join(", ") ||
          "vacío"}
      </p>
    </>
  );
};

const App = ({ user = null }) => {
  return (
    <AuthenticationContext value={{ user }}>
      <CartProvider products={products}>
        <CartView />
      </CartProvider>
    </AuthenticationContext>
  );
};

const cartText = () => screen.getByTestId("cart").textContent;
const userA = { id: 10, email: "nuevo@test.com", role: "user" };
const superAdmin = { id: 1, email: "super@test.com", role: "super-admin" };

describe("Carrito por usuario", () => {
  beforeEach(() => localStorage.clear());

  test("otro usuario no ve el carrito del anterior", () => {
    const { rerender } = render(<App user={userA} />);
    fireEvent.click(screen.getByText("agregar buds"));
    expect(cartText()).toBe("Redmi Buds 6 x1");

    rerender(<App user={null} />);
    expect(cartText()).toBe("vacío");

    rerender(<App user={superAdmin} />);
    expect(cartText()).toBe("vacío");
  });

  test("al volver a loguearse, el usuario recupera su carrito", () => {
    const { rerender } = render(<App user={userA} />);
    fireEvent.click(screen.getByText("agregar buds"));

    rerender(<App user={null} />);
    rerender(<App user={userA} />);
    expect(cartText()).toBe("Redmi Buds 6 x1");
  });

  test("lo cargado como visitante se suma al carrito al loguearse", () => {
    const { rerender } = render(<App user={userA} />);
    fireEvent.click(screen.getByText("agregar buds"));
    rerender(<App user={null} />);

    fireEvent.click(screen.getByText("agregar buds"));
    fireEvent.click(screen.getByText("agregar iphone"));
    rerender(<App user={userA} />);
    expect(cartText()).toBe("Redmi Buds 6 x2, iPhone 15 x1");

    rerender(<App user={null} />);
    expect(cartText()).toBe("vacío");
  });

  test("no deja agregar más unidades que el stock", () => {
    render(<App user={userA} />);
    const addIphone = screen.getByText("agregar iphone");
    fireEvent.click(addIphone);
    fireEvent.click(addIphone);
    fireEvent.click(addIphone);
    expect(cartText()).toBe("iPhone 15 x2");
  });
});

describe("Botón Agregar al carrito", () => {
  beforeEach(() => localStorage.clear());

  const renderCard = (product) =>
    render(
      <AuthenticationContext value={{ user: userA }}>
        <CartProvider products={products}>
          <MemoryRouter>
            <ProductCard product={product} />
            <CartView />
          </MemoryRouter>
        </CartProvider>
      </AuthenticationContext>,
    );

  test("muestra 'Agregado ✓' un momento y vuelve al texto normal", () => {
    vi.useFakeTimers();
    try {
      renderCard(products[0]);
      fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
      expect(screen.getByRole("button", { name: "Agregado ✓" })).toBeTruthy();
      expect(cartText()).toBe("Redmi Buds 6 x1");
      act(() => vi.advanceTimersByTime(1500));
      expect(screen.getByRole("button", { name: "Agregar al carrito" })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  test("al llegar al stock disponible se deshabilita", () => {
    vi.useFakeTimers();
    try {
      renderCard(products[1]);
      fireEvent.click(screen.getByRole("button", { name: "Agregar al carrito" }));
      fireEvent.click(screen.getByRole("button", { name: "Agregado ✓" }));
      act(() => vi.advanceTimersByTime(1500));
      const button = screen.getByRole("button", { name: "Máximo en el carrito" });
      expect(button.disabled).toBe(true);
      expect(cartText()).toBe("iPhone 15 x2");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("Cuentas de administración", () => {
  beforeEach(() => localStorage.clear());

  test("un super-admin no puede agregar productos al carrito", () => {
    render(<App user={superAdmin} />);
    fireEvent.click(screen.getByText("agregar buds"));
    expect(cartText()).toBe("vacío");
  });

  test("lo cargado como visitante no pasa a la cuenta admin y se conserva", () => {
    const { rerender } = render(<App user={null} />);
    fireEvent.click(screen.getByText("agregar buds"));

    rerender(<App user={superAdmin} />);
    expect(cartText()).toBe("vacío");

    rerender(<App user={null} />);
    expect(cartText()).toBe("Redmi Buds 6 x1");
  });
});

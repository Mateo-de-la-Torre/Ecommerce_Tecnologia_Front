import { render, screen, fireEvent } from "@testing-library/react";
import { describe, test, expect, vi } from "vitest";
import { MemoryRouter } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { CartContext } from "../components/Cart/CartContext";
import Footer from "../components/Footer/Footer";
import Login from "../components/Auth/Login";
import Register from "../components/Auth/Register";

vi.mock("../components/Services/api", () => ({
  authApi: { login: vi.fn(), register: vi.fn() },
}));

const renderWithProviders = (ui) =>
  render(
    <AuthenticationContext value={{ user: null, handleUserLogin: vi.fn() }}>
      <CartContext.Provider value={{ addToCart: vi.fn(), getMaxQuantity: () => 1 }}>
        <MemoryRouter>{ui}</MemoryRouter>
      </CartContext.Provider>
    </AuthenticationContext>,
  );

describe("Accesibilidad", () => {
  test("los links externos del footer usan rel noopener", () => {
    renderWithProviders(<Footer />);
    ["Instagram", "Facebook", "Twitter"].forEach((name) => {
      const link = screen.getByRole("link", { name });
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
    });
  });

  test.each([
    ["Login", <Login key="login" />],
    ["Register", <Register key="register" />],
  ])("el ojito de %s es un botón que muestra y oculta la contraseña", (_, ui) => {
    renderWithProviders(ui);
    const input = screen.getByPlaceholderText("Ingresa tu contraseña");
    const toggle = screen.getByRole("button", { name: "Mostrar contraseña" });

    expect(toggle.getAttribute("type")).toBe("button");
    fireEvent.click(toggle);
    expect(input.getAttribute("type")).toBe("text");
    expect(screen.getByRole("button", { name: "Ocultar contraseña" }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Ocultar contraseña" }));
    expect(input.getAttribute("type")).toBe("password");
  });
});

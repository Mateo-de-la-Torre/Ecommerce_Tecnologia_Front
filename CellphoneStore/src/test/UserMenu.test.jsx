import { render, screen, fireEvent } from "@testing-library/react";
import { describe, test, expect, vi } from "vitest";
import { MemoryRouter } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { CartContext } from "../components/Cart/CartContext";
import Header from "../components/Header/Header";
import { getUserDisplay } from "../components/Utils/auth";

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

describe("Menú del perfil", () => {
  test("el navbar muestra iniciales y nombre, sin el email ni 'Salir' a la vista", () => {
    renderHeader({ id: 3, role: "user", email: "mateo.delatorre@gmail.com" });
    const toggle = screen.getByRole("button", { name: "Mateo" });
    expect(toggle.textContent).toContain("MD");
    expect(screen.queryByText("mateo.delatorre@gmail.com")).toBeNull();
    expect(screen.queryByText("Salir")).toBeNull();
  });

  test("al tocarlo se despliega con el email, Mis pedidos y Salir", async () => {
    renderHeader({ id: 3, role: "user", email: "mateo.delatorre@gmail.com" });
    fireEvent.click(screen.getByRole("button", { name: "Mateo" }));

    expect(await screen.findByText("mateo.delatorre@gmail.com")).toBeTruthy();
    expect(screen.getByText("Mis pedidos")).toBeTruthy();
    expect(screen.getByText("Salir")).toBeTruthy();
  });

  test("un visitante sigue viendo el ícono para iniciar sesión", () => {
    renderHeader(null);
    expect(screen.getByRole("link", { name: "Iniciar sesión" })).toBeTruthy();
  });
});

describe("getUserDisplay", () => {
  test("arma nombre e iniciales desde el email", () => {
    expect(getUserDisplay({ email: "mateo.delatorre@gmail.com" })).toEqual({ name: "Mateo", initials: "MD" });
    expect(getUserDisplay({ email: "superadmin@cellphone.com" })).toEqual({ name: "Superadmin", initials: "SU" });
    expect(getUserDisplay({ email: "juan_perez@test.com" })).toEqual({ name: "Juan", initials: "JP" });
  });

  test("si el token trae nombre, usa ese", () => {
    expect(getUserDisplay({ name: "Laura Suez", email: "x@test.com" })).toEqual({ name: "Laura", initials: "LS" });
  });
});

import { render, screen, fireEvent, within } from "@testing-library/react";
import { describe, test, expect, vi } from "vitest";
import { MemoryRouter, Routes, Route, useLocation } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { CartContext } from "../components/Cart/CartContext";
import Header from "../components/Header/Header";

const ShowPath = () => <p data-testid="path">{useLocation().pathname}</p>;

const renderHeader = (handleUserLogout) =>
  render(
    <AuthenticationContext
      value={{
        user: { id: 3, email: "cliente@test.com", role: "user" },
        isAuthenticated: true,
        handleUserLogout,
      }}
    >
      <CartContext.Provider value={{ itemCount: 0 }}>
        <MemoryRouter initialEntries={["/home"]}>
          <Header />
          <Routes>
            <Route path="*" element={<ShowPath />} />
          </Routes>
        </MemoryRouter>
      </CartContext.Provider>
    </AuthenticationContext>,
  );

describe("Cerrar sesión", () => {
  test("'Salir' pide confirmación y cancelar no cierra la sesión", async () => {
    const logout = vi.fn();
    renderHeader(logout);
    fireEvent.click(screen.getByRole("button", { name: "Cliente" }));
    fireEvent.click(await screen.findByText("Salir"));

    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("¿Estás seguro que querés cerrar sesión?");
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    expect(logout).not.toHaveBeenCalled();
    expect(screen.getByTestId("path").textContent).toBe("/home");
  });

  test("confirmar cierra la sesión y lleva al login", async () => {
    const logout = vi.fn();
    renderHeader(logout);
    fireEvent.click(screen.getByRole("button", { name: "Cliente" }));
    fireEvent.click(await screen.findByText("Salir"));

    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar sesión" }));

    expect(logout).toHaveBeenCalledOnce();
    expect(screen.getByTestId("path").textContent).toBe("/login");
  });
});

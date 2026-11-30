import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import { MemoryRouter, Routes, Route, useLocation } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { CartContext } from "../components/Cart/CartContext";
import {
  ProtectedRoute,
  GuestRoute,
} from "../components/ProtectedRoute/ProtectedRoute";

vi.mock("../components/Notification/Notification", () => ({
  errorToast: vi.fn(),
  successToast: vi.fn(),
}));

vi.mock("../components/Services/api", () => ({
  ordersApi: { create: vi.fn() },
  usersApi: { getAll: vi.fn(), changeRole: vi.fn(), setActive: vi.fn() },
}));

import { ordersApi, usersApi } from "../components/Services/api";
import CheckoutConfirmation from "../components/Cart/CheckoutConfirmation";
import Users from "../components/Users/Users";
import Header from "../components/Header/Header";

const ShowPath = () => <p data-testid="path">{useLocation().pathname}</p>;
const ShowFrom = () => (
  <p data-testid="from">{useLocation().state?.from ?? "(sin from)"}</p>
);

const withAuth = (auth, ui, initialEntries) =>
  render(
    <AuthenticationContext value={auth}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </AuthenticationContext>,
  );

const customer = { id: 10, email: "c@test.com", role: "user" };

describe("Rutas", () => {
  test("un usuario logueado que entra a /login va a /home", () => {
    withAuth(
      { isAuthenticated: true, user: customer },
      <Routes>
        <Route path="/login" element={<GuestRoute><p>form login</p></GuestRoute>} />
        <Route path="/home" element={<ShowPath />} />
      </Routes>,
      ["/login"],
    );
    expect(screen.queryByText("form login")).toBeNull();
    expect(screen.getByTestId("path").textContent).toBe("/home");
  });

  test("un visitante ve el login normalmente", () => {
    withAuth(
      { isAuthenticated: false, user: null },
      <Routes>
        <Route path="/login" element={<GuestRoute><p>form login</p></GuestRoute>} />
      </Routes>,
      ["/login"],
    );
    expect(screen.getByText("form login")).toBeTruthy();
  });

  test("una ruta protegida manda al login recordando de dónde venía", () => {
    withAuth(
      { isAuthenticated: false, user: null },
      <Routes>
        <Route path="/orders" element={<ProtectedRoute><p>órdenes</p></ProtectedRoute>} />
        <Route path="/login" element={<ShowFrom />} />
      </Routes>,
      ["/orders"],
    );
    expect(screen.getByTestId("from").textContent).toBe("/orders");
  });

  test("al loguearse, vuelve a la página de origen", () => {
    withAuth(
      { isAuthenticated: true, user: customer },
      <Routes>
        <Route path="/login" element={<GuestRoute><p>form login</p></GuestRoute>} />
        <Route path="*" element={<ShowPath />} />
      </Routes>,
      [{ pathname: "/login", state: { from: "/cart/checkout" } }],
    );
    expect(screen.getByTestId("path").textContent).toBe("/cart/checkout");
  });
});

describe("Checkout", () => {
  const cart = {
    cartItems: [{ id: 1, name: "Redmi Buds 6", price: 100, quantity: 2 }],
    totalPrice: 200,
    itemCount: 2,
    clearCart: vi.fn(),
  };

  const renderCheckout = (token = "tok") =>
    withAuth(
      { token },
      <CartContext.Provider value={cart}>
        <Routes>
          <Route path="/cart/checkout" element={<CheckoutConfirmation />} />
          <Route path="/login" element={<ShowFrom />} />
        </Routes>
      </CartContext.Provider>,
      ["/cart/checkout"],
    );

  beforeEach(() => vi.clearAllMocks());

  test("doble clic en 'Confirmar compra' crea UNA sola orden", async () => {
    ordersApi.create.mockReturnValue(
      new Promise((r) => setTimeout(() => r({ id: 7, total: 200 }), 50)),
    );
    renderCheckout();
    const button = screen.getByRole("button", { name: "Confirmar compra" });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(ordersApi.create).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Procesando..." }).disabled).toBe(true);
    await screen.findByText(/Compra confirmada/);
  });

  test("muestra el total que guardó el servidor", async () => {
    ordersApi.create.mockResolvedValue({ id: 8, total: "250.00" });
    renderCheckout();
    fireEvent.click(screen.getByRole("button", { name: "Confirmar compra" }));
    await screen.findByText(/Compra confirmada/);
    expect(screen.getByText(/Total pagado/).textContent).toContain(
      (250).toLocaleString(),
    );
  });

  test("sin sesión, manda al login para volver al checkout", () => {
    renderCheckout(null);
    fireEvent.click(screen.getByRole("button", { name: "Confirmar compra" }));
    expect(screen.getByTestId("from").textContent).toBe("/cart/checkout");
  });
});

describe("Usuarios (super-admin)", () => {
  const superAdmin = { id: 1, email: "super@test.com", role: "super-admin" };
  const listed = [
    superAdmin,
    { id: 2, email: "cliente@test.com", role: "user", active: true },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    usersApi.getAll.mockResolvedValue(listed);
    usersApi.changeRole.mockResolvedValue(null);
    usersApi.setActive.mockResolvedValue(null);
  });

  const renderUsers = () =>
    withAuth({ token: "tok", user: superAdmin }, <Users />, ["/users"]);

  const chooseRole = async (role) => {
    const select = (await screen.findAllByRole("combobox"))[1];
    fireEvent.change(select, { target: { value: role } });
    return select;
  };

  test("al elegir un rol pide confirmación con el email y el rol nuevo", async () => {
    renderUsers();
    await chooseRole("admin");

    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain(
      "¿Estás seguro que querés cambiar el rol del usuario cliente@test.com a admin?",
    );
    expect(usersApi.changeRole).not.toHaveBeenCalled();
  });

  test("Aceptar guarda el rol nuevo", async () => {
    renderUsers();
    await chooseRole("admin");
    fireEvent.click(await screen.findByRole("button", { name: "Aceptar" }));

    await waitFor(() => expect(usersApi.changeRole).toHaveBeenCalledWith(2, "admin"));
    expect(await screen.findAllByRole("combobox")).toHaveLength(2);
    expect((await screen.findAllByRole("combobox"))[1].value).toBe("admin");
    expect(usersApi.setActive).not.toHaveBeenCalled();
  });

  test("Cancelar no guarda nada y el selector vuelve al rol anterior", async () => {
    renderUsers();
    const select = await chooseRole("admin");
    expect(select.value).toBe("admin");

    fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
    expect(select.value).toBe("user");
    expect(usersApi.changeRole).not.toHaveBeenCalled();
  });

  test("desactivar no guarda un cambio de rol cancelado", async () => {
    renderUsers();
    await chooseRole("admin");
    fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
    fireEvent.click(screen.getByRole("button", { name: "Desactivar" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Desactivar" }));

    await waitFor(() => expect(usersApi.setActive).toHaveBeenCalledWith(2, false));
    expect(usersApi.changeRole).not.toHaveBeenCalled();
    await waitFor(() =>
      expect(screen.getByText("cliente@test.com").closest("tr").textContent).toContain("Inactivo"),
    );
  });

  test("desactivar pide confirmación y cancelar no guarda nada", async () => {
    renderUsers();
    await screen.findAllByRole("combobox");
    fireEvent.click(screen.getByRole("button", { name: "Desactivar" }));

    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain(
      "¿Estás seguro que querés desactivar a cliente@test.com?",
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(usersApi.setActive).not.toHaveBeenCalled();
  });

  test("ascender a super-admin muestra una advertencia extra", async () => {
    renderUsers();
    await chooseRole("super-admin");
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("Un super-admin tiene control total");
  });

  test("solo el super-admin ve 'Usuarios' en el menú", () => {
    const renderHeader = (user) =>
      render(
        <AuthenticationContext value={{ user, isAuthenticated: true, handleUserLogout: vi.fn() }}>
          <CartContext.Provider value={{ itemCount: 0 }}>
            <MemoryRouter>
              <Header />
            </MemoryRouter>
          </CartContext.Provider>
        </AuthenticationContext>,
      );

    const { unmount } = renderHeader({ id: 2, email: "admin@test.com", role: "admin" });
    expect(screen.queryByRole("link", { name: "Usuarios" })).toBeNull();
    expect(screen.getByRole("link", { name: "Inventario" })).toBeTruthy();
    unmount();

    renderHeader(superAdmin);
    expect(screen.getByRole("link", { name: "Usuarios" }).getAttribute("href")).toBe("/users");
  });

  test("un admin que entra a /users vuelve al inicio", () => {
    withAuth(
      { token: "tok", user: { id: 2, email: "admin@test.com", role: "admin" }, isAuthenticated: true },
      <Routes>
        <Route path="/users" element={<ProtectedRoute allowedRoles={["super-admin"]}><Users /></ProtectedRoute>} />
        <Route path="*" element={<ShowPath />} />
      </Routes>,
      ["/users"],
    );
    expect(screen.getByTestId("path").textContent).toBe("/home");
    expect(usersApi.getAll).not.toHaveBeenCalled();
  });
});

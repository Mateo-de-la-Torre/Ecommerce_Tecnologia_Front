import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import { MemoryRouter, Routes, Route, useLocation } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import Login from "../components/Auth/Login";
import Register from "../components/Auth/Register";
import { ProtectedRoute, CustomerRoute } from "../components/ProtectedRoute/ProtectedRoute";
import { decodeToken } from "../components/Utils/auth";

vi.mock("../components/Services/api", () => ({
  authApi: { login: vi.fn(), register: vi.fn() },
}));

import { authApi } from "../components/Services/api";

const ShowPath = () => {
  const location = useLocation();
  return <p data-testid="path">{location.pathname}</p>;
};

const renderAt = (path, element, { user = null, handleUserLogin = vi.fn(), sessionExpired = false, state } = {}) =>
  render(
    <AuthenticationContext value={{ user, isAuthenticated: Boolean(user), handleUserLogin, sessionExpired }}>
      <MemoryRouter initialEntries={[{ pathname: path, state }]}>
        <Routes>
          <Route path={path} element={element} />
          <Route path="*" element={<ShowPath />} />
        </Routes>
      </MemoryRouter>
    </AuthenticationContext>,
  );

const fill = (email, password) => {
  fireEvent.change(screen.getByPlaceholderText("correo@ejemplo.com"), { target: { value: email } });
  fireEvent.change(screen.getByPlaceholderText("Ingresa tu contraseña"), { target: { value: password } });
};

const toBase64Url = (object) => {
  const bytes = new TextEncoder().encode(JSON.stringify(object));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const makeToken = (payload) => `header.${toBase64Url(payload)}.firma`;

beforeEach(() => vi.clearAllMocks());

describe("Login", () => {
  test("valida el email antes de llamar al back", () => {
    renderAt("/login", <Login />);
    fill("no-es-email", "Clave1234");
    fireEvent.click(screen.getByRole("button", { name: /INICIAR SESIÓN/ }));

    expect(screen.getByText("Debes ingresar un email válido.")).toBeTruthy();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  test("exige la contraseña", () => {
    renderAt("/login", <Login />);
    fill("cliente@test.com", "");
    fireEvent.click(screen.getByRole("button", { name: /INICIAR SESIÓN/ }));

    expect(screen.getByText("Debes ingresar tu contraseña.")).toBeTruthy();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  test("con credenciales correctas guarda la sesión y va al inicio", async () => {
    authApi.login.mockResolvedValue("token-valido");
    const handleUserLogin = vi.fn();
    renderAt("/login", <Login />, { handleUserLogin });
    fill("cliente@test.com", "Clave1234");
    fireEvent.click(screen.getByRole("button", { name: /INICIAR SESIÓN/ }));

    await waitFor(() => expect(screen.getByTestId("path").textContent).toBe("/home"));
    expect(authApi.login).toHaveBeenCalledWith("cliente@test.com", "Clave1234");
    expect(handleUserLogin).toHaveBeenCalledWith("token-valido");
  });

  test("con credenciales incorrectas muestra el error del back y no navega", async () => {
    authApi.login.mockRejectedValue(new Error("Email y/o contraseña incorrectos"));
    const handleUserLogin = vi.fn();
    renderAt("/login", <Login />, { handleUserLogin });
    fill("cliente@test.com", "mala");
    fireEvent.click(screen.getByRole("button", { name: /INICIAR SESIÓN/ }));

    expect((await screen.findByRole("alert")).textContent).toBe("Email y/o contraseña incorrectos");
    expect(handleUserLogin).not.toHaveBeenCalled();
    expect(screen.queryByTestId("path")).toBeNull();

    fireEvent.change(screen.getByPlaceholderText("Ingresa tu contraseña"), { target: { value: "otra" } });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("después de registrarse muestra que la cuenta se creó", () => {
    renderAt("/login", <Login />, { state: { registered: true } });
    expect(screen.getByText("Tu cuenta se creó correctamente. Ya podés iniciar sesión.")).toBeTruthy();
  });

  test("si la sesión expiró lo avisa en el formulario", () => {
    renderAt("/login", <Login />, { sessionExpired: true, state: { from: "/orders" } });
    expect(screen.getByText("Tu sesión expiró. Volvé a iniciar sesión.")).toBeTruthy();
    expect(screen.queryByText("Iniciá sesión para continuar.")).toBeNull();
  });

  test("si viene de una página protegida pide iniciar sesión para continuar", () => {
    renderAt("/login", <Login />, { state: { from: "/cart/checkout" } });
    expect(screen.getByText("Iniciá sesión para continuar.")).toBeTruthy();
  });
});

describe("Registro", () => {
  test.each(["corta1A", "sinmayuscula1", "SinNumeros"])(
    "rechaza la contraseña débil '%s'",
    (password) => {
      renderAt("/register", <Register />);
      fill("nuevo@test.com", password);
      fireEvent.click(screen.getByRole("button", { name: "REGISTRARSE →" }));

      expect(authApi.register).not.toHaveBeenCalled();
      expect(screen.getByText(/al menos 8 caracteres, una\s+mayúscula y un número/)).toBeTruthy();
    },
  );

  test("aunque el back devuelva token, no inicia sesión y lleva al login", async () => {
    const handleUserLogin = vi.fn();
    authApi.register.mockResolvedValue({ token: "tok.en.nuevo" });
    renderAt("/register", <Register />, { handleUserLogin });
    fill("nuevo@test.com", "Clave123");
    fireEvent.click(screen.getByRole("button", { name: "REGISTRARSE →" }));

    await waitFor(() => expect(screen.getByTestId("path").textContent).toBe("/login"));
    expect(handleUserLogin).not.toHaveBeenCalled();
  });

  test("con datos válidos registra y lleva al login", async () => {
    authApi.register.mockResolvedValue({});
    renderAt("/register", <Register />);
    fill("nuevo@test.com", "Clave1234");
    fireEvent.click(screen.getByRole("button", { name: "REGISTRARSE →" }));

    await waitFor(() => expect(screen.getByTestId("path").textContent).toBe("/login"));
    expect(authApi.register).toHaveBeenCalledWith("nuevo@test.com", "Clave1234");
  });
});

describe("Rutas protegidas", () => {
  const panel = (
    <ProtectedRoute allowedRoles={["admin", "super-admin"]}>
      <p>Panel admin</p>
    </ProtectedRoute>
  );

  test("un cliente que entra a una ruta de admin vuelve al inicio", () => {
    renderAt("/inventory", panel, { user: { id: 3, role: "user" } });
    expect(screen.queryByText("Panel admin")).toBeNull();
    expect(screen.getByTestId("path").textContent).toBe("/home");
  });

  test("un admin ve la ruta de admin", () => {
    renderAt("/inventory", panel, { user: { id: 1, role: "admin" } });
    expect(screen.getByText("Panel admin")).toBeTruthy();
  });

  test("un admin no puede entrar al carrito y ve el aviso", () => {
    renderAt("/cart", <CustomerRoute><p>Carrito</p></CustomerRoute>, { user: { id: 1, role: "admin" } });
    expect(screen.queryByText("Carrito")).toBeNull();
    expect(screen.getByRole("alert").textContent).toContain("no pueden realizar compras");
  });

  test("clientes y visitantes sí entran al carrito", () => {
    renderAt("/cart", <CustomerRoute><p>Carrito</p></CustomerRoute>);
    expect(screen.getByText("Carrito")).toBeTruthy();
  });
});

describe("decodeToken", () => {
  const future = Math.floor(Date.now() / 1000) + 3600;

  test("lee bien los datos con tildes y eñes", () => {
    const user = decodeToken(makeToken({
      "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress": "muñoz@test.com",
      name: "José",
      exp: future,
    }));
    expect(user.email).toBe("muñoz@test.com");
    expect(user.name).toBe("José");
  });

  test("traduce los claims y los roles del token de C#", () => {
    const claims = "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/";
    const roleClaim = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";
    const make = (role) =>
      decodeToken(makeToken({ [`${claims}nameidentifier`]: "12", [`${claims}emailaddress`]: "c@test.com", [roleClaim]: role, exp: future }));

    expect(make("Client")).toMatchObject({ id: 12, email: "c@test.com", role: "user" });
    expect(make("Admin").role).toBe("admin");
    expect(make("Superadmin").role).toBe("super-admin");
  });

  test("un token vencido o roto no da usuario", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(decodeToken(makeToken({ id: 7, exp: Math.floor(Date.now() / 1000) - 10 }))).toBeNull();
    expect(decodeToken("esto-no-es-un-token")).toBeNull();
    expect(decodeToken(null)).toBeNull();
  });
});

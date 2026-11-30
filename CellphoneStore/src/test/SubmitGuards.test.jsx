import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router";
import ContactForm from "../components/ContactForm/ContactForm";
import Register from "../components/Auth/Register";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { formatPrice } from "../components/Utils/format";

vi.mock("../components/Notification/Notification", () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
}));

vi.mock("@emailjs/browser", () => ({
  default: { sendForm: vi.fn() },
}));

vi.mock("../components/Services/api", () => ({
  authApi: { register: vi.fn() },
}));

import emailjs from "@emailjs/browser";
import { authApi } from "../components/Services/api";

const deferred = () => {
  let resolve, reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

beforeEach(() => vi.clearAllMocks());

const fillContact = () => {
  fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Mateo" } });
  fireEvent.change(screen.getByLabelText("Email"), { target: { value: "m@test.com" } });
  fireEvent.change(screen.getByLabelText("Asunto"), { target: { value: "Consulta" } });
  fireEvent.change(screen.getByLabelText("Mensaje"), { target: { value: "Quiero saber del stock" } });
};

describe("Formulario de contacto", () => {
  test("no se envía dos veces y muestra 'Enviando...'", async () => {
    const send = deferred();
    emailjs.sendForm.mockReturnValue(send.promise);
    render(<ContactForm />);
    fillContact();

    const button = screen.getByRole("button", { name: /Enviar Consulta/ });
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.submit(button.closest("form"));

    expect(emailjs.sendForm).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Enviando..." }).disabled).toBe(true);

    send.resolve();
    expect(await screen.findByText("¡Gracias por escribirnos!")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Enviar otra consulta" }));
    expect(screen.getByLabelText("Nombre").value).toBe("");
  });

  test("si falla, se puede volver a intentar", async () => {
    emailjs.sendForm.mockRejectedValueOnce(new Error("sin red"));
    render(<ContactForm />);
    fillContact();

    fireEvent.click(screen.getByRole("button", { name: /Enviar Consulta/ }));
    expect((await screen.findByRole("alert")).textContent).toBe("No se pudo enviar el mensaje. Intentá nuevamente.");

    const button = await screen.findByRole("button", { name: /Enviar Consulta/ });
    expect(button.disabled).toBe(false);
    emailjs.sendForm.mockResolvedValueOnce();
    fireEvent.click(button);
    expect(emailjs.sendForm).toHaveBeenCalledTimes(2);
  });
});

const renderRegister = () =>
  render(
    <AuthenticationContext value={{ handleUserLogin: vi.fn() }}>
      <MemoryRouter>
        <Register />
      </MemoryRouter>
    </AuthenticationContext>,
  );

const fillRegister = () => {
  fireEvent.change(screen.getByPlaceholderText("correo@ejemplo.com"), { target: { value: "nuevo@test.com" } });
  fireEvent.change(screen.getByPlaceholderText("Ingresa tu contraseña"), { target: { value: "Clave1234" } });
};

describe("Registro", () => {
  test("no se registra dos veces con doble clic", async () => {
    const request = deferred();
    authApi.register.mockReturnValue(request.promise);
    renderRegister();
    fillRegister();

    const button = screen.getByRole("button", { name: "REGISTRARSE →" });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(authApi.register).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "REGISTRANDO..." }).disabled).toBe(true);

    request.resolve();
    await request.promise;
    await waitFor(() => expect(authApi.register).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("si el email ya existe, se puede corregir y reintentar", async () => {
    authApi.register.mockRejectedValueOnce(new Error("El email ya está registrado"));
    renderRegister();
    fillRegister();

    fireEvent.click(screen.getByRole("button", { name: "REGISTRARSE →" }));
    expect((await screen.findByRole("alert")).textContent).toBe("El email ya está registrado");

    const button = await screen.findByRole("button", { name: "REGISTRARSE →" });
    expect(button.disabled).toBe(false);
  });
});

describe("formatPrice", () => {
  test("usa el formato argentino", () => {
    expect(formatPrice(976000)).toBe("$976.000");
    expect(formatPrice("250.00")).toBe("$250");
    expect(formatPrice(1234.5)).toBe("$1.234,5");
    expect(formatPrice(null)).toBe("$0");
  });
});

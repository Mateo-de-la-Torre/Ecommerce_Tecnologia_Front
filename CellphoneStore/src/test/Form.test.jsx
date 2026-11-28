import { render, screen, fireEvent } from "@testing-library/react";
import { describe, test, expect, vi } from "vitest";
import ContactForm from "../components/ContactForm/ContactForm";

vi.mock("@emailjs/browser", () => ({
  default: {
    sendForm: vi.fn(),
  },
}));

describe("ContactForm", () => {
  test("debe mostrar error si el nombre es muy corto", () => {
    render(<ContactForm />);

    fireEvent.change(screen.getByPlaceholderText("Tu nombre completo"), {
      target: { value: "Jo" },
    });

    fireEvent.change(screen.getByPlaceholderText("correo@ejemplo.com"), {
      target: { value: "test@gmail.com" },
    });

    fireEvent.change(screen.getByPlaceholderText("¿En qué podemos ayudarte?"), {
      target: { value: "Consulta técnica" },
    });

    fireEvent.click(screen.getByText(/Enviar Consulta/i));

    expect(screen.getByText("Nombre muy corto (mínimo 3 caracteres)")).toBeTruthy();
    expect(screen.getByText("El mensaje es muy corto (mínimo 10 caracteres)")).toBeTruthy();
    expect(screen.getByPlaceholderText("Tu nombre completo").className).toContain("is-invalid");
  });
});

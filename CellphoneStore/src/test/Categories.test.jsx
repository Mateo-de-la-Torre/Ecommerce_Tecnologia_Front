import { useState } from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import { MemoryRouter } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { CartContext } from "../components/Cart/CartContext";

vi.mock("../components/Notification/Notification", () => ({
  errorToast: vi.fn(),
  successToast: vi.fn(),
}));

vi.mock("../components/Services/api", () => ({
  categoriesApi: {
    getAll: vi.fn(() => Promise.resolve(null)),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    setActive: vi.fn(),
  },
}));

import { categoriesApi } from "../components/Services/api";
import { errorToast } from "../components/Notification/Notification";
import Categories from "../components/Categories/Categories";
import Header from "../components/Header/Header";

const initial = [
  { id: 1, name: "Celulares", active: true },
  { id: 2, name: "Accesorios", active: true },
];
const products = [
  { id: 10, name: "iPhone", categoryId: 1 },
  { id: 11, name: "Galaxy", categoryId: 1 },
];

const Harness = () => {
  const [categories, setCategories] = useState(initial);
  return (
    <Categories categories={categories} setCategories={setCategories} products={products} />
  );
};

const rowOf = (name) => screen.getByRole("cell", { name }).closest("tr");

describe("Categorías", () => {
  beforeEach(() => vi.clearAllMocks());

  test("lista las categorías con la cantidad de productos", () => {
    render(<Harness />);
    expect(within(rowOf("Celulares")).getAllByRole("cell")[2].textContent).toBe("2");
    expect(within(rowOf("Accesorios")).getAllByRole("cell")[2].textContent).toBe("0");
  });

  test("crea una categoría y la agrega a la lista", async () => {
    categoriesApi.create.mockResolvedValue({ id: 3, name: "Tablets" });
    render(<Harness />);
    fireEvent.change(screen.getByLabelText("Nueva categoría"), { target: { value: "  Tablets " } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    await waitFor(() => expect(categoriesApi.create).toHaveBeenCalledWith("Tablets"));
    expect(await screen.findByText("Tablets")).toBeTruthy();
    expect(screen.getAllByRole("row").slice(1).map((r) => r.cells[1].textContent)).toEqual([
      "Celulares",
      "Accesorios",
      "Tablets",
    ]);
    expect(screen.getByLabelText("Nueva categoría").value).toBe("");
  });

  test("no deja crear vacía ni repetida", () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    expect(screen.getByText("El nombre es obligatorio.")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Nueva categoría"), { target: { value: "celulares" } });
    fireEvent.click(screen.getByRole("button", { name: "Agregar" }));
    expect(screen.getByText("Ya existe una categoría con ese nombre.")).toBeTruthy();
    expect(categoriesApi.create).not.toHaveBeenCalled();
  });

  test("renombra una categoría", async () => {
    categoriesApi.update.mockResolvedValue({ id: 2, name: "Fundas" });
    render(<Harness />);
    fireEvent.click(within(rowOf("Accesorios")).getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByLabelText("Nombre de Accesorios"), { target: { value: "Fundas" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    await waitFor(() => expect(categoriesApi.update).toHaveBeenCalledWith(2, "Fundas"));
    expect(await screen.findByText("Fundas")).toBeTruthy();
    expect(screen.queryByText("Accesorios")).toBeNull();
  });

  test("al renombrar no deja usar el nombre de otra categoría", () => {
    render(<Harness />);
    fireEvent.click(within(rowOf("Accesorios")).getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByLabelText("Nombre de Accesorios"), { target: { value: "CELULARES" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText("Ya existe una categoría con ese nombre.")).toBeTruthy();
    expect(categoriesApi.update).not.toHaveBeenCalled();
  });

  test("cancelar la edición deja el nombre como estaba", () => {
    render(<Harness />);
    fireEvent.click(within(rowOf("Accesorios")).getByRole("button", { name: "Editar" }));
    fireEvent.change(screen.getByLabelText("Nombre de Accesorios"), { target: { value: "Otra" } });
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByText("Accesorios")).toBeTruthy();
    expect(categoriesApi.update).not.toHaveBeenCalled();
  });

  test("elimina una categoría sin productos después de confirmar", async () => {
    categoriesApi.remove.mockResolvedValue(null);
    render(<Harness />);
    fireEvent.click(within(rowOf("Accesorios")).getByRole("button", { name: "Eliminar" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("Accesorios");
    fireEvent.click(within(dialog).getByRole("button", { name: "Eliminar" }));
    await waitFor(() => expect(categoriesApi.remove).toHaveBeenCalledWith(2));
    await waitFor(() => expect(screen.queryByText("Accesorios")).toBeNull());
  });

  test("una categoría con productos no muestra Eliminar, solo Desactivar", () => {
    render(<Harness />);
    const row = within(rowOf("Celulares"));
    expect(row.queryByRole("button", { name: "Eliminar" })).toBeNull();
    expect(row.getByRole("button", { name: "Desactivar" })).toBeTruthy();
    expect(row.getByText("Activa")).toBeTruthy();
  });

  test("desactiva una categoría avisando cuántos productos se ocultan", async () => {
    categoriesApi.setActive.mockResolvedValue(null);
    render(<Harness />);
    fireEvent.click(within(rowOf("Celulares")).getByRole("button", { name: "Desactivar" }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("Se van a ocultar de la tienda sus 2 producto(s).");
    fireEvent.click(within(dialog).getByRole("button", { name: "Desactivar" }));
    await waitFor(() => expect(categoriesApi.setActive).toHaveBeenCalledWith(1, false));
    expect(await within(rowOf("Celulares")).findByText("Inactiva")).toBeTruthy();
    expect(within(rowOf("Celulares")).getByRole("button", { name: "Activar" })).toBeTruthy();
  });

  test("activa una categoría inactiva", async () => {
    categoriesApi.setActive.mockResolvedValue(null);
    categoriesApi.getAll.mockResolvedValueOnce([
      { id: 1, name: "Celulares", active: false },
      { id: 2, name: "Accesorios", active: true },
    ]);
    render(<Harness />);
    const button = await within(rowOf("Celulares")).findByRole("button", { name: "Activar" });
    fireEvent.click(button);
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Activar" }));
    await waitFor(() => expect(categoriesApi.setActive).toHaveBeenCalledWith(1, true));
    expect(await within(rowOf("Celulares")).findByText("Activa")).toBeTruthy();
  });

  test("si el back rechaza, muestra el error y no cambia la lista", async () => {
    categoriesApi.remove.mockRejectedValue(new Error("No se puede eliminar"));
    render(<Harness />);
    fireEvent.click(within(rowOf("Accesorios")).getByRole("button", { name: "Eliminar" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Eliminar" }));
    await waitFor(() => expect(errorToast).toHaveBeenCalledWith("No se puede eliminar"));
    expect(screen.getByText("Accesorios")).toBeTruthy();
  });

  test("el menú muestra 'Categorías' a admin y super-admin, no al cliente", () => {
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

    for (const role of ["admin", "super-admin"]) {
      const { unmount } = renderHeader({ id: 1, email: "a@test.com", role });
      expect(screen.getByRole("link", { name: "Categorías" }).getAttribute("href")).toBe("/categories");
      unmount();
    }
    renderHeader({ id: 2, email: "c@test.com", role: "user" });
    expect(screen.queryByRole("link", { name: "Categorías" })).toBeNull();
  });
});

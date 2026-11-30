import { render, screen, fireEvent, within, waitFor } from "@testing-library/react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import { useState } from "react";
import { MemoryRouter } from "react-router";
import { AuthenticationContext } from "../components/Services/Auth/auth.context";
import { CartContext } from "../components/Cart/CartContext";

vi.mock("../components/Notification/Notification", () => ({
  errorToast: vi.fn(),
  successToast: vi.fn(),
}));

vi.mock("../components/Services/api", () => ({
  productsApi: { getAll: vi.fn(), create: vi.fn(), update: vi.fn(), setActive: vi.fn() },
  ordersApi: { getAll: vi.fn(), updateStatus: vi.fn() },
  categoriesApi: { getAll: vi.fn(() => Promise.resolve(null)) },
}));

import { productsApi, ordersApi } from "../components/Services/api";
import Inventory from "../components/Products/Inventory";
import Orders from "../components/Orders/Orders";
import Header from "../components/Header/Header";

const admin = { id: 1, email: "admin@test.com", role: "admin" };

const CATEGORIES = [
  { id: 1, name: "Celulares", active: true },
  { id: 2, name: "Accesorios", active: true },
];

const PRODUCTS = [
  { id: 1, name: "Redmi Buds 6", image: "/a.webp", categoryId: 2, price: 38000, description: "", active: true, stock: 6 },
  { id: 2, name: "iPhone 15", image: "/b.webp", categoryId: 1, price: 900000, description: "", active: true, stock: 0 },
  { id: 3, name: "Galaxy A23", image: "/c.webp", categoryId: 1, price: 300000, description: "", active: false, stock: 3 },
];

const InventoryWithState = () => {
  const [products, setProducts] = useState(PRODUCTS);
  return <Inventory products={products} setProducts={setProducts} categories={CATEGORIES} />;
};

const renderWithAuth = (ui) =>
  render(
    <AuthenticationContext value={{ token: "tok", user: admin, isAuthenticated: true }}>
      <MemoryRouter>{ui}</MemoryRouter>
    </AuthenticationContext>,
  );

const fill = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const productRows = () =>
  screen
    .getAllByRole("row")
    .slice(1)
    .map((row) => row.textContent);

describe("Inventario", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    productsApi.getAll.mockResolvedValue(PRODUCTS);
    productsApi.setActive.mockResolvedValue(null);
  });

  test("una categoría inactiva se marca en la tabla y no se ofrece para productos nuevos", () => {
    const categories = [
      { id: 1, name: "Celulares", active: true },
      { id: 2, name: "Accesorios", active: false },
    ];
    const WithInactive = () => {
      const [products, setProducts] = useState(PRODUCTS);
      return <Inventory products={products} setProducts={setProducts} categories={categories} />;
    };
    renderWithAuth(<WithInactive />);

    const budsRow = screen.getByText("Redmi Buds 6").closest("tr");
    expect(within(budsRow).getByText("Categoría inactiva")).toBeTruthy();
    const iphoneRow = screen.getByText("iPhone 15").closest("tr");
    expect(within(iphoneRow).queryByText("Categoría inactiva")).toBeNull();

    const options = () => [...screen.getByLabelText("Categoría").options].map((o) => o.textContent);
    expect(options()).toEqual(["Seleccionar categoría", "Celulares"]);

    fireEvent.click(within(budsRow).getByRole("button", { name: "Editar" }));
    expect(options()).toEqual(["Seleccionar categoría", "Celulares", "Accesorios (inactiva)"]);
    expect(screen.getByLabelText("Categoría").value).toBe("2");
  });

  test("valida precio > 0, stock entero ≥ 0 y la ruta de la imagen", () => {
    renderWithAuth(<InventoryWithState />);
    fill("Nombre", "Producto nuevo");
    fill("Imagen", "imagen.webp");
    fill("Categoría", "1");
    fill("Precio", "-5");
    fill("Stock", "2.5");
    fireEvent.click(screen.getByRole("button", { name: "Agregar producto" }));

    expect(screen.getByText("El precio tiene que ser mayor a 0.")).toBeTruthy();
    expect(screen.getByText("El stock tiene que ser un número entero, 0 o mayor.")).toBeTruthy();
    expect(screen.getByText(/Usá una ruta de \/public/)).toBeTruthy();
    expect(productsApi.create).not.toHaveBeenCalled();
  });

  test("con datos válidos crea el producto", async () => {
    productsApi.create.mockResolvedValue({ id: 99, name: "Producto nuevo" });
    renderWithAuth(<InventoryWithState />);
    fill("Nombre", "  Producto nuevo  ");
    fill("Imagen", "/phones/Iphone15.webp");
    fill("Categoría", "1");
    fill("Precio", "1500");
    fill("Stock", "0");
    fireEvent.click(screen.getByRole("button", { name: "Agregar producto" }));

    expect(productsApi.create).toHaveBeenCalledWith({
      name: "Producto nuevo",
      image: "/phones/Iphone15.webp",
      categoryId: 1,
      price: 1500,
      description: "",
      stock: 0,
    });
    await waitFor(() => expect(productRows().some((row) => row.includes("Producto nuevo"))).toBe(true));
    expect(productsApi.setActive).not.toHaveBeenCalled();
  });

  test("al recargar trae los productos con el token, incluidos los inactivos", async () => {
    productsApi.getAll.mockResolvedValue([...PRODUCTS, { id: 4, name: "Funda vieja", image: "/d.webp", categoryId: 2, price: 1000, description: "", active: false, stock: 1 }]);
    renderWithAuth(<InventoryWithState />);
    await waitFor(() => expect(productRows()).toHaveLength(4));
  });

  test("muestra el nombre de la categoría que viene del back", () => {
    renderWithAuth(<InventoryWithState />);
    expect(productRows()[0]).toContain("Accesorios");
    expect(productRows()[1]).toContain("Celulares");
  });

  test("crear un producto inactivo lo da de baja después de crearlo", async () => {
    productsApi.create.mockResolvedValue({ id: 99, name: "Producto nuevo", active: true });
    renderWithAuth(<InventoryWithState />);
    fill("Nombre", "Producto nuevo");
    fill("Imagen", "/phones/Iphone15.webp");
    fill("Categoría", "2");
    fill("Precio", "1500");
    fill("Stock", "3");
    fireEvent.click(screen.getByLabelText("Activo"));
    fireEvent.click(screen.getByRole("button", { name: "Agregar producto" }));

    await waitFor(() => expect(productsApi.setActive).toHaveBeenCalledWith(99, false));
  });

  test("al editar solo cambia el estado si se tocó el switch", async () => {
    productsApi.update.mockResolvedValue({});
    renderWithAuth(<InventoryWithState />);
    fireEvent.click(screen.getAllByRole("button", { name: "Editar" })[0]);
    fill("Precio", "40000");
    fireEvent.click(screen.getByRole("button", { name: "Actualizar producto" }));

    await waitFor(() => expect(productsApi.update).toHaveBeenCalledWith(1, expect.objectContaining({ price: 40000, categoryId: 2 })));
    expect(productsApi.update.mock.calls[0][1]).not.toHaveProperty("active");
    expect(productsApi.setActive).not.toHaveBeenCalled();
  });

  test("muestra la vista previa de la imagen cargada", () => {
    renderWithAuth(<InventoryWithState />);
    fill("Imagen", "/phones/Iphone15.webp");
    fill("Nombre", "iPhone 15");
    const preview = screen.getByAltText("iPhone 15");
    expect(preview.getAttribute("src")).toBe("/phones/Iphone15.webp");

    fireEvent.error(preview);
    expect(screen.getByText("No se encontró la imagen")).toBeTruthy();
  });

  test("busca por nombre y filtra por categoría y estado", () => {
    renderWithAuth(<InventoryWithState />);
    expect(productRows()).toHaveLength(3);

    fireEvent.change(screen.getByLabelText("Buscar productos"), { target: { value: "iphone" } });
    expect(productRows()).toHaveLength(1);
    expect(productRows()[0]).toContain("iPhone 15");

    fireEvent.change(screen.getByLabelText("Buscar productos"), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText("Filtrar por categoría"), { target: { value: "1" } });
    expect(productRows()).toHaveLength(2);

    fireEvent.change(screen.getByLabelText("Filtrar por estado"), { target: { value: "inactive" } });
    expect(productRows()).toHaveLength(1);
    expect(productRows()[0]).toContain("Galaxy A23");
  });

  test("dar de baja pide confirmación con el nombre del producto", () => {
    renderWithAuth(<InventoryWithState />);
    fireEvent.click(screen.getAllByRole("button", { name: "Dar de baja" })[0]);
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain('¿Querés dar de baja "Redmi Buds 6"?');
  });

  test("dar de baja usa el endpoint de desactivar", async () => {
    renderWithAuth(<InventoryWithState />);
    fireEvent.click(screen.getAllByRole("button", { name: "Dar de baja" })[0]);
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Dar de baja" }));

    await waitFor(() => expect(productsApi.setActive).toHaveBeenCalledWith(1, false));
    expect(productsApi.update).not.toHaveBeenCalled();
  });
});

const ORDERS = [
  {
    id: 1, total: 76000, createdAt: "2026-10-01T10:00:00Z",
    user: { id: 5, email: "ana@test.com" },
    products: [{ id: 1, name: "Redmi Buds 6", price: 38000, quantity: 2 }],
  },
  {
    id: 2, total: 900000, createdAt: "2026-10-20T10:00:00Z",
    user: { id: 6, email: "beto@test.com" },
    products: [{ id: 2, name: "iPhone 15", price: 900000, quantity: 1 }],
  },
];

describe("Órdenes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ordersApi.getAll.mockResolvedValue(ORDERS);
  });

  test("ordena por más recientes y muestra el total vendido", async () => {
    renderWithAuth(<Orders />);
    await screen.findByText("ana@test.com");
    expect(productRows()[0]).toContain("beto@test.com");
    expect(screen.getByText(/2 de 2 órdenes/)).toBeTruthy();
    expect(screen.getByText("$976.000")).toBeTruthy();
  });

  test("busca por email, número de orden o producto", async () => {
    renderWithAuth(<Orders />);
    await screen.findByText("ana@test.com");
    const search = screen.getByLabelText("Buscar órdenes");

    fireEvent.change(search, { target: { value: "ana@" } });
    expect(productRows()).toHaveLength(1);

    fireEvent.change(search, { target: { value: "#2" } });
    expect(productRows()[0]).toContain("beto@test.com");

    fireEvent.change(search, { target: { value: "redmi" } });
    expect(productRows()[0]).toContain("ana@test.com");
  });

  test("'Ver detalle' muestra productos, cantidades y total", async () => {
    renderWithAuth(<Orders />);
    await screen.findByText("ana@test.com");
    fireEvent.click(screen.getAllByRole("button", { name: "Ver detalle" })[1]);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Orden #1")).toBeTruthy();
    expect(dialog.textContent).toContain("ana@test.com");
    expect(dialog.textContent).toContain("Redmi Buds 6");
    expect(dialog.textContent).toContain("$76.000");
  });
});

describe("Modo oscuro", () => {
  test("el botón del navbar alterna el tema y lo recuerda", () => {
    localStorage.clear();
    document.documentElement.removeAttribute("data-bs-theme");
    render(
      <AuthenticationContext value={{ user: null, isAuthenticated: false }}>
        <CartContext.Provider value={{ itemCount: 0 }}>
          <MemoryRouter>
            <Header />
          </MemoryRouter>
        </CartContext.Provider>
      </AuthenticationContext>,
    );

    expect(document.documentElement.getAttribute("data-bs-theme")).toBe("light");
    fireEvent.click(screen.getByRole("button", { name: "Activar modo oscuro" }));
    expect(document.documentElement.getAttribute("data-bs-theme")).toBe("dark");
    expect(localStorage.getItem("techprecise_theme")).toBe("dark");

    fireEvent.click(screen.getByRole("button", { name: "Activar modo claro" }));
    expect(document.documentElement.getAttribute("data-bs-theme")).toBe("light");
  });
});

describe("Estado de las órdenes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ordersApi.getAll.mockResolvedValue(ORDERS.map((o) => ({ ...o, status: "pending" })));
    ordersApi.updateStatus = vi.fn().mockResolvedValue({});
  });

  test("cambiar el estado pide confirmación y lo guarda al aceptar", async () => {
    renderWithAuth(<Orders />);
    await screen.findByText("ana@test.com");
    fireEvent.change(screen.getByLabelText("Estado de la orden 1"), { target: { value: "shipped" } });

    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("¿Estás seguro que querés cambiar la orden #1 de Pendiente a Enviada?");
    expect(ordersApi.updateStatus).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Aceptar" }));
    expect(ordersApi.updateStatus).toHaveBeenCalledWith(1, "shipped");
    await waitFor(() =>
      expect(screen.getByLabelText("Estado de la orden 1").value).toBe("shipped"),
    );
  });

  test("cancelar la confirmación deja el estado como estaba", async () => {
    renderWithAuth(<Orders />);
    await screen.findByText("ana@test.com");
    const select = screen.getByLabelText("Estado de la orden 1");
    fireEvent.change(select, { target: { value: "cancelled" } });

    const dialog = await screen.findByRole("dialog");
    expect(dialog.textContent).toContain("deja de contar en el total vendido");
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancelar" }));

    expect(select.value).toBe("pending");
    expect(ordersApi.updateStatus).not.toHaveBeenCalled();
  });

  test("filtra por estado y las canceladas no suman al total vendido", async () => {
    ordersApi.getAll.mockResolvedValue([
      { ...ORDERS[0], status: "cancelled" },
      { ...ORDERS[1], status: "delivered" },
    ]);
    renderWithAuth(<Orders />);
    await screen.findByText("ana@test.com");

    expect(screen.getByText("$900.000", { selector: "strong" })).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Filtrar por estado"), { target: { value: "cancelled" } });
    expect(productRows()).toHaveLength(1);
    expect(productRows()[0]).toContain("ana@test.com");
  });
});

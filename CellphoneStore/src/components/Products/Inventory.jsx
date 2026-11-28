import { useState, useContext, useEffect } from "react";
import Table from "react-bootstrap/Table";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Badge from "react-bootstrap/Badge";
import { AuthenticationContext } from "../Services/Auth/auth.context";
import { errorToast, successToast } from "../Notification/Notification";
import { productsApi, categoriesApi } from "../Services/api";
import ConfirmModal from "../ConfirmModal/ConfirmModal";
import ProductFilters from "../ProductFilters/ProductFilters";
import {
  getCategoryLabel,
  filterProducts,
  EMPTY_FILTERS,
} from "../Utils/products";
import { formatPrice } from "../Utils/format";

// Estado inicial del formulario (también se usa para limpiarlo tras guardar)
const initialProductForm = {
  name: "",
  image: "",
  categoryId: "",
  price: "",
  description: "",
  active: true,
  stock: "",
};

const validateProduct = (form) => {
  const errors = {};
  const price = Number(form.price);
  const stock = Number(form.stock);

  if (!form.name.trim()) errors.name = "El nombre es obligatorio.";

  if (!form.image.trim()) errors.image = "La imagen es obligatoria.";
  else if (!/^(https?:\/\/|\/)/.test(form.image.trim()))
    errors.image =
      "Usá una ruta de /public (ej. /phones/Iphone15.webp) o una URL https://";

  if (!form.categoryId) errors.categoryId = "Elegí una categoría.";

  if (form.price === "") errors.price = "El precio es obligatorio.";
  else if (!(price > 0)) errors.price = "El precio tiene que ser mayor a 0.";

  if (form.stock === "") errors.stock = "El stock es obligatorio.";
  else if (!Number.isInteger(stock) || stock < 0)
    errors.stock = "El stock tiene que ser un número entero, 0 o mayor.";

  return errors;
};

const Inventory = ({ products = [], setProducts, categories = [], setCategories }) => {
  const { token } = useContext(AuthenticationContext); // credencial para los pedidos protegidos
  const [productForm, setProductForm] = useState(initialProductForm); // datos del formulario
  const [formErrors, setFormErrors] = useState({});
  const [imageError, setImageError] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null); // si tiene id, estamos editando; si es null, creando
  const [savingProduct, setSavingProduct] = useState(false); // deshabilita el botón mientras se guarda
  const [productToToggle, setProductToToggle] = useState(null); // producto pendiente de dar de baja/reactivar
  const [togglingId, setTogglingId] = useState(null); // id del producto cuyo estado se está cambiando
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  useEffect(() => {
    productsApi
      .getAll()
      .then((data) => {
        if (Array.isArray(data)) setProducts(data);
      })
      .catch((error) => console.error(error));
  }, [setProducts]);

  useEffect(() => {
    if (!setCategories) return;
    categoriesApi
      .getAll()
      .then((data) => {
        if (Array.isArray(data)) setCategories(data);
      })
      .catch((error) => console.error(error));
  }, [setCategories]);

  const isCategoryInactive = (categoryId) =>
    categories.some((category) => category.id === categoryId && category.active === false);
  const originalCategoryId = products.find((item) => item.id === editingProductId)?.categoryId;
  const selectableCategories = categories.filter(
    (category) => category.active !== false || category.id === originalCategoryId,
  );

  // Vuelve el formulario a su estado inicial y sale del modo edición.
  const resetForm = () => {
    setProductForm(initialProductForm);
    setFormErrors({});
    setImageError(false);
    setEditingProductId(null);
  };

  // Actualiza el campo del formulario que el usuario está modificando.
  // Para el switch "Activo" usamos `checked` en vez de `value`.
  const handleInputChange = (event) => {
    const { name, value, type, checked } = event.target;
    setProductForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
    setFormErrors((current) => ({ ...current, [name]: undefined }));
    if (name === "image") setImageError(false);
  };

  // Carga los datos de un producto en el formulario para editarlo.
  const handleEditProduct = (product) => {
    setEditingProductId(product.id);
    setFormErrors({});
    setImageError(false);
    setProductForm({
      name: product.name || "",
      image: product.image || "",
      categoryId: product.categoryId?.toString() || "",
      price: product.price?.toString() || "",
      description: product.description || "",
      active: Boolean(product.active),
      stock: product.stock?.toString() || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Guarda el producto: crea uno nuevo (POST) o actualiza el existente (PUT).
  const handleSaveProduct = async (event) => {
    event.preventDefault(); // evita que el formulario recargue la página

    // Validación de campos obligatorios antes de enviar al backend.
    const errors = validateProduct(productForm);
    if (Object.keys(errors).length) {
      setFormErrors(errors);
      errorToast("Revisá los campos marcados en rojo.");
      return;
    }

    if (!token) {
      errorToast("Necesitás iniciar sesión como administrador.");
      return;
    }

    // Convertimos precio y stock a número antes de mandarlos.
    const payload = {
      name: productForm.name.trim(),
      image: productForm.image.trim(),
      categoryId: Number(productForm.categoryId),
      price: Number(productForm.price),
      description: productForm.description.trim(),
      stock: Number(productForm.stock),
    };
    const { active } = productForm;

    setSavingProduct(true);

    try {
      // Si estamos editando usamos PUT sobre el id; si no, POST para crear.
      if (editingProductId) {
        const original = products.find((item) => item.id === editingProductId);
        await productsApi.update(editingProductId, payload);
        if (original && Boolean(original.active) !== active) {
          await productsApi.setActive(editingProductId, active);
        }
        const updatedProduct = { ...original, id: editingProductId, ...payload, active };
        setProducts((current) =>
          current.map((item) =>
            item.id === editingProductId ? updatedProduct : item,
          ),
        );
        successToast("Producto actualizado correctamente.");
      } else {
        // Al crear, el backend sí devuelve el producto nuevo (con su id),
        // así que lo agregamos a la lista existente.
        const newProduct = await productsApi.create(payload);
        if (!active) await productsApi.setActive(newProduct.id, false);
        setProducts((current) => [...current, { ...newProduct, active }]);
        successToast("Producto creado correctamente.");
      }

      resetForm(); // limpiamos el formulario para la próxima carga
    } catch (err) {
      errorToast(err.message);
    } finally {
      setSavingProduct(false);
    }
  };

  // Abre el modal de confirmación recordando qué producto se quiere cambiar.
  const openToggleConfirm = (product) => {
    if (!token) {
      errorToast("Necesitás iniciar sesión como administrador.");
      return;
    }
    setProductToToggle(product);
  };

  // Da de baja o reactiva el producto seleccionado cambiando su flag `active`
  // (baja lógica). Se ejecuta al confirmar en el modal.
  const confirmToggleActive = async () => {
    if (!productToToggle) return;

    const product = productToToggle;
    const nextActive = !product.active; // invertimos el estado actual
    setProductToToggle(null);
    setTogglingId(product.id); // marcamos este producto como "en proceso de cambio"

    try {
      // Baja lógica: cambiamos el estado del producto en vez de borrarlo.
      await productsApi.setActive(product.id, nextActive);

      setProducts((current) =>
        current.map((item) =>
          item.id === product.id ? { ...item, active: nextActive } : item,
        ),
      );
      if (editingProductId === product.id) resetForm();
      successToast(
        nextActive
          ? "Producto reactivado correctamente."
          : "Producto dado de baja correctamente.",
      );
    } catch (err) {
      errorToast(err.message);
    } finally {
      setTogglingId(null);
    }
  };

  const filteredProducts = filterProducts(products, filters, { matchId: true });

  return (
    <div className="admin-panel container mt-4">
      <h1 className="mb-4">INVENTARIO</h1>
      <p className="text-secondary mb-4">
        Aquí puedes gestionar tus productos.
      </p>

      {/* Sección 1: formulario para crear o editar un producto */}
      <section className="mb-5">
        {/* El título cambia según estemos creando o editando */}
        <h2>
          {editingProductId
            ? `Editar producto #${editingProductId}`
            : "Agregar producto"}
        </h2>
        <Form onSubmit={handleSaveProduct} noValidate>
          <div className="row gy-3">
            <div className="col-md-6">
              <Form.Group controlId="product-name">
                <Form.Label>Nombre</Form.Label>
                <Form.Control
                  name="name"
                  value={productForm.name}
                  onChange={handleInputChange}
                  placeholder="Nombre del producto"
                  isInvalid={!!formErrors.name}
                />
                <Form.Control.Feedback type="invalid">
                  {formErrors.name}
                </Form.Control.Feedback>
              </Form.Group>
            </div>
            <div className="col-md-6">
              <Form.Group controlId="product-image">
                <Form.Label>Imagen</Form.Label>
                <Form.Control
                  name="image"
                  value={productForm.image}
                  onChange={handleInputChange}
                  placeholder="/phones/Iphone15.webp o https://..."
                  isInvalid={!!formErrors.image}
                />
                <Form.Control.Feedback type="invalid">
                  {formErrors.image}
                </Form.Control.Feedback>
                <Form.Text muted>
                  Ruta de una imagen de la carpeta <code>public</code> o una URL.
                </Form.Text>
              </Form.Group>
            </div>
            <div className="col-md-4">
              <Form.Group controlId="product-category">
                <Form.Label>Categoría</Form.Label>
                <Form.Select
                  name="categoryId"
                  value={productForm.categoryId}
                  onChange={handleInputChange}
                  isInvalid={!!formErrors.categoryId}
                >
                  <option value="">Seleccionar categoría</option>
                  {selectableCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                      {category.active === false ? " (inactiva)" : ""}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">
                  {formErrors.categoryId}
                </Form.Control.Feedback>
              </Form.Group>
            </div>
            <div className="col-md-4">
              <Form.Group controlId="product-price">
                <Form.Label>Precio</Form.Label>
                <Form.Control
                  name="price"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={productForm.price}
                  onChange={handleInputChange}
                  placeholder="0.00"
                  isInvalid={!!formErrors.price}
                />
                <Form.Control.Feedback type="invalid">
                  {formErrors.price}
                </Form.Control.Feedback>
              </Form.Group>
            </div>
            <div className="col-md-4">
              <Form.Group controlId="product-stock">
                <Form.Label>Stock</Form.Label>
                <Form.Control
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  value={productForm.stock}
                  onChange={handleInputChange}
                  placeholder="Cantidad"
                  isInvalid={!!formErrors.stock}
                />
                <Form.Control.Feedback type="invalid">
                  {formErrors.stock}
                </Form.Control.Feedback>
              </Form.Group>
            </div>
            <div className="col-md-9">
              <Form.Group controlId="product-description">
                <Form.Label>Descripción</Form.Label>
                <Form.Control
                  name="description"
                  as="textarea"
                  rows={4}
                  value={productForm.description}
                  onChange={handleInputChange}
                  placeholder="Descripción del producto"
                />
              </Form.Group>
            </div>
            <div className="col-md-3">
              <Form.Label>Vista previa</Form.Label>
              <div className="inventory-preview border rounded d-flex align-items-center justify-content-center">
                {productForm.image.trim() && !imageError ? (
                  <img
                    src={productForm.image.trim()}
                    alt={productForm.name || "Vista previa del producto"}
                    onError={() => setImageError(true)}
                  />
                ) : (
                  <span className="text-muted small text-center px-2">
                    {imageError
                      ? "No se encontró la imagen"
                      : "Sin imagen"}
                  </span>
                )}
              </div>
            </div>
            <div className="col-12 d-flex align-items-center gap-3">
              <Form.Check
                type="switch"
                id="product-active-switch"
                name="active"
                checked={productForm.active}
                onChange={handleInputChange}
                label="Activo"
              />
              <Button type="submit" variant="primary" disabled={savingProduct}>
                {savingProduct
                  ? "Guardando..."
                  : editingProductId
                    ? "Actualizar producto"
                    : "Agregar producto"}
              </Button>
              {editingProductId && (
                <Button variant="secondary" onClick={resetForm}>
                  Cancelar
                </Button>
              )}
            </div>
          </div>
        </Form>
      </section>

      {/* Sección 2: tabla con todos los productos cargados */}
      <section>
        <h2 className="mb-3">Productos existentes</h2>
        <ProductFilters
          filters={filters}
          onChange={setFilters}
          categories={categories}
          showing={filteredProducts.length}
          total={products.length}
          searchPlaceholder="Buscar por nombre o ID..."
          showStatus
        />
        <Table responsive bordered hover className="align-middle">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Nombre</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Stock</th>
              <th>Activo</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filteredProducts.length === 0 && (
              <tr>
                <td colSpan={7} className="text-center text-secondary">
                  No hay productos que coincidan con la búsqueda.
                </td>
              </tr>
            )}
            {filteredProducts.map((product) => (
              <tr
                key={product.id}
                className={editingProductId === product.id ? "table-active" : ""}
              >
                <td>{product.id}</td>
                <td>{product.name}</td>
                <td>
                  {getCategoryLabel(categories, product.categoryId)}
                  {isCategoryInactive(product.categoryId) && (
                    <Badge bg="secondary" className="ms-2">Categoría inactiva</Badge>
                  )}
                </td>
                <td>{formatPrice(product.price)}</td>
                <td className={product.stock === 0 ? "text-danger fw-bold" : ""}>
                  {product.stock}
                </td>
                <td>{product.active ? "Sí" : "No"}</td>
                <td className="d-flex gap-2">
                  {/* Botón Editar: carga el producto en el formulario de arriba */}
                  <Button
                    size="sm"
                    variant="outline-primary"
                    onClick={() => handleEditProduct(product)}
                  >
                    Editar
                  </Button>
                  {/* Botón que alterna entre dar de baja y reactivar según el estado */}
                  <Button
                    size="sm"
                    variant={
                      product.active ? "outline-danger" : "outline-success"
                    }
                    disabled={togglingId === product.id}
                    onClick={() => openToggleConfirm(product)}
                  >
                    {product.active ? "Dar de baja" : "Reactivar"}
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </section>

      {/* Modal de confirmación: pide aprobar antes de dar de baja o reactivar */}
      <ConfirmModal
        show={!!productToToggle}
        title={
          productToToggle?.active ? "Confirmar baja" : "Confirmar reactivación"
        }
        confirmLabel={productToToggle?.active ? "Dar de baja" : "Reactivar"}
        confirmVariant={productToToggle?.active ? "danger" : "success"}
        onConfirm={confirmToggleActive}
        onCancel={() => setProductToToggle(null)}
      >
        {productToToggle?.active
          ? `¿Querés dar de baja "${productToToggle?.name}"? Dejará de mostrarse en la tienda.`
          : `¿Querés reactivar "${productToToggle?.name}"? Volverá a mostrarse en la tienda.`}
      </ConfirmModal>
    </div>
  );
};

export default Inventory;

import { useEffect, useState } from "react";
import Table from "react-bootstrap/Table";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Badge from "react-bootstrap/Badge";
import { errorToast, successToast } from "../Notification/Notification";
import { categoriesApi } from "../Services/api";
import ConfirmModal from "../ConfirmModal/ConfirmModal";

const validateName = (name, categories, currentId = null) => {
  const trimmed = name.trim();
  if (!trimmed) return "El nombre es obligatorio.";
  const repeated = categories.some(
    (category) =>
      category.id !== currentId &&
      category.name.toLowerCase() === trimmed.toLowerCase(),
  );
  if (repeated) return "Ya existe una categoría con ese nombre.";
  return "";
};

const Categories = ({ categories = [], setCategories, products = [] }) => {
  const [newName, setNewName] = useState("");
  const [newError, setNewError] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editError, setEditError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [categoryToDelete, setCategoryToDelete] = useState(null);
  const [categoryToToggle, setCategoryToToggle] = useState(null);

  useEffect(() => {
    categoriesApi
      .getAll()
      .then((data) => {
        if (Array.isArray(data)) setCategories(data);
      })
      .catch((error) => console.error(error));
  }, [setCategories]);

  const countProducts = (categoryId) =>
    products.filter((product) => product.categoryId === categoryId).length;

  const handleCreate = async (e) => {
    e.preventDefault();
    const error = validateName(newName, categories);
    setNewError(error);
    if (error) return;

    setCreating(true);
    try {
      const created = await categoriesApi.create(newName.trim());
      setCategories((current) => [...current, created]);
      setNewName("");
      successToast("Categoría creada correctamente.");
    } catch (err) {
      errorToast(err.message);
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (category) => {
    setEditingId(category.id);
    setEditName(category.name);
    setEditError("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditError("");
  };

  const handleUpdate = async (category) => {
    const error = validateName(editName, categories, category.id);
    setEditError(error);
    if (error) return;

    if (editName.trim() === category.name) {
      cancelEdit();
      return;
    }

    setSavingId(category.id);
    try {
      const updated = await categoriesApi.update(category.id, editName.trim());
      setCategories((current) =>
        current.map((c) => (c.id === updated.id ? updated : c)),
      );
      setEditingId(null);
      successToast("Categoría actualizada correctamente.");
    } catch (err) {
      errorToast(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const confirmDelete = async () => {
    const category = categoryToDelete;
    setCategoryToDelete(null);
    setSavingId(category.id);
    try {
      await categoriesApi.remove(category.id);
      setCategories((current) => current.filter((c) => c.id !== category.id));
      successToast("Categoría eliminada.");
    } catch (err) {
      errorToast(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const confirmToggleActive = async () => {
    const category = categoryToToggle;
    const nextActive = category.active === false;
    setCategoryToToggle(null);
    setSavingId(category.id);
    try {
      await categoriesApi.setActive(category.id, nextActive);
      setCategories((current) =>
        current.map((c) => (c.id === category.id ? { ...c, active: nextActive } : c)),
      );
      successToast(nextActive ? "Categoría activada." : "Categoría desactivada.");
    } catch (err) {
      errorToast(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const toggleCount = categoryToToggle ? countProducts(categoryToToggle.id) : 0;
  const toggleIsActive = categoryToToggle?.active !== false;

  return (
    <div className="container mt-4">
      <h1 className="mb-4">CATEGORÍAS</h1>
      <p className="text-secondary mb-4">
        Creá, renombrá, activá o desactivá las categorías de los productos.
      </p>

      <Form onSubmit={handleCreate} noValidate className="mb-4">
        <Form.Label htmlFor="new-category">Nueva categoría</Form.Label>
        <div className="d-flex gap-2 align-items-start" style={{ maxWidth: "480px" }}>
          <div className="flex-grow-1">
            <Form.Control
              id="new-category"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setNewError("");
              }}
              isInvalid={!!newError}
            />
            <Form.Control.Feedback type="invalid">{newError}</Form.Control.Feedback>
          </div>
          <Button type="submit" disabled={creating}>
            {creating ? "Guardando..." : "Agregar"}
          </Button>
        </div>
      </Form>

      {categories.length === 0 ? (
        <p>Todavía no hay categorías.</p>
      ) : (
        <Table responsive bordered hover className="align-middle">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Nombre</th>
              <th>Productos</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => {
              const isEditing = editingId === category.id;
              const isSaving = savingId === category.id;
              const productCount = countProducts(category.id);
              const isActive = category.active !== false;
              return (
                <tr key={category.id}>
                  <td>{category.id}</td>
                  <td>
                    {isEditing ? (
                      <>
                        <Form.Control
                          value={editName}
                          onChange={(e) => {
                            setEditName(e.target.value);
                            setEditError("");
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") handleUpdate(category);
                            if (e.key === "Escape") cancelEdit();
                          }}
                          isInvalid={!!editError}
                          aria-label={`Nombre de ${category.name}`}
                          autoFocus
                        />
                        <Form.Control.Feedback type="invalid">{editError}</Form.Control.Feedback>
                      </>
                    ) : (
                      category.name
                    )}
                  </td>
                  <td>{productCount}</td>
                  <td>
                    <Badge bg={isActive ? "success" : "secondary"}>
                      {isActive ? "Activa" : "Inactiva"}
                    </Badge>
                  </td>
                  <td>
                    <div className="d-flex gap-2">
                      {isEditing ? (
                        <>
                          <Button size="sm" disabled={isSaving} onClick={() => handleUpdate(category)}>
                            {isSaving ? "Guardando..." : "Guardar"}
                          </Button>
                          <Button size="sm" variant="secondary" disabled={isSaving} onClick={cancelEdit}>
                            Cancelar
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="sm"
                            variant="outline-primary"
                            disabled={isSaving}
                            onClick={() => startEdit(category)}
                          >
                            Editar
                          </Button>
                          <Button
                            size="sm"
                            variant={isActive ? "outline-danger" : "outline-success"}
                            disabled={isSaving}
                            onClick={() => setCategoryToToggle(category)}
                          >
                            {isActive ? "Desactivar" : "Activar"}
                          </Button>
                          {productCount === 0 && (
                            <Button
                              size="sm"
                              variant="danger"
                              style={{ backgroundColor: "#8b1a1a", borderColor: "#8b1a1a" }}
                              disabled={isSaving}
                              onClick={() => setCategoryToDelete(category)}
                            >
                              Eliminar
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}

      <ConfirmModal
        show={!!categoryToToggle}
        title={toggleIsActive ? "Desactivar categoría" : "Activar categoría"}
        confirmLabel={toggleIsActive ? "Desactivar" : "Activar"}
        confirmVariant={toggleIsActive ? "outline-danger" : "success"}
        onConfirm={confirmToggleActive}
        onCancel={() => setCategoryToToggle(null)}
      >
        {toggleIsActive ? (
          <>
            ¿Estás seguro que querés desactivar la categoría{" "}
            <strong>{categoryToToggle?.name}</strong>?
            {toggleCount > 0
              ? ` Se van a ocultar de la tienda sus ${toggleCount} producto(s).`
              : ""}
          </>
        ) : (
          <>
            ¿Estás seguro que querés activar la categoría{" "}
            <strong>{categoryToToggle?.name}</strong>? Sus productos activos
            vuelven a mostrarse en la tienda.
          </>
        )}
      </ConfirmModal>

      <ConfirmModal
        show={!!categoryToDelete}
        title="Eliminar categoría"
        confirmLabel="Eliminar"
        confirmVariant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setCategoryToDelete(null)}
      >
        ¿Estás seguro que querés eliminar la categoría{" "}
        <strong>{categoryToDelete?.name}</strong>?
      </ConfirmModal>
    </div>
  );
};

export default Categories;

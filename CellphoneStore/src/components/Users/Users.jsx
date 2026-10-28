import { useState, useEffect, useContext } from "react";
import Table from "react-bootstrap/Table";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Badge from "react-bootstrap/Badge";
import { AuthenticationContext } from "../Services/Auth/auth.context";
import { errorToast, successToast } from "../Notification/Notification";
import { usersApi } from "../Services/api";
import ConfirmModal from "../ConfirmModal/ConfirmModal";

const ROLES = ["user", "admin", "super-admin"];

const Users = () => {
  const { token, user: currentUser } = useContext(AuthenticationContext);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [pendingRoleChange, setPendingRoleChange] = useState(null);
  const [userToToggle, setUserToToggle] = useState(null);

  const isSuperAdmin = currentUser?.role === "super-admin";

  useEffect(() => {
    usersApi
      .getAll()
      .then((data) => setUsers(data))
      .catch((err) => errorToast(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  const saveUser = async (userToSave, successMessage) => {
    setSavingId(userToSave.id);

    try {
      const updated = await usersApi.update(userToSave.id, {
        email: userToSave.email,
        role: userToSave.role,
        active: userToSave.active,
      });
      setUsers((current) =>
        current.map((u) => (u.id === updated.id ? { ...u, ...updated } : u)),
      );
      successToast(successMessage || "Usuario actualizado correctamente.");
    } catch (err) {
      errorToast(err.message);
    } finally {
      setSavingId(null);
    }
  };

  const handleRoleChange = (user, role) => {
    if (role !== user.role) setPendingRoleChange({ user, role });
  };

  const confirmRoleChange = () => {
    const { user, role } = pendingRoleChange;
    setPendingRoleChange(null);
    saveUser({ ...user, role }, "Rol actualizado correctamente.");
  };

  const confirmToggleActive = () => {
    const user = userToToggle;
    const nextActive = !user.active;
    setUserToToggle(null);
    saveUser(
      { ...user, active: nextActive },
      nextActive ? "Usuario activado." : "Usuario desactivado.",
    );
  };

  return (
    <div className="container mt-4">
      <h1 className="mb-4">USUARIOS</h1>
      <p className="text-secondary mb-4">
        {isSuperAdmin
          ? "Gestioná los roles y el estado de los usuarios."
          : "Listado de usuarios (solo lectura)."}
      </p>

      {loading ? (
        <p>Cargando usuarios...</p>
      ) : (
        <Table responsive bordered hover className="align-middle">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Email</th>
              <th>Rol</th>
              <th>Estado</th>
              {isSuperAdmin && <th>Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const isSelf = user.id === currentUser?.id;
              const selectedRole =
                pendingRoleChange?.user.id === user.id
                  ? pendingRoleChange.role
                  : user.role;
              return (
                <tr key={user.id}>
                  <td>{user.id}</td>
                  <td>{user.email}</td>
                  <td>
                    {isSuperAdmin ? (
                      <Form.Select
                        value={selectedRole}
                        disabled={isSelf || savingId === user.id}
                        onChange={(e) => handleRoleChange(user, e.target.value)}
                        style={{ maxWidth: "180px" }}
                        aria-label={`Rol de ${user.email}`}
                      >
                        {ROLES.map((role) => (
                          <option key={role} value={role}>
                            {role}
                          </option>
                        ))}
                      </Form.Select>
                    ) : (
                      user.role
                    )}
                  </td>
                  <td>
                    <Badge bg={user.active ? "success" : "secondary"}>
                      {user.active ? "Activo" : "Inactivo"}
                    </Badge>
                  </td>
                  {isSuperAdmin && (
                    <td>
                      <Button
                        size="sm"
                        variant={user.active ? "outline-danger" : "outline-success"}
                        disabled={isSelf || savingId === user.id}
                        onClick={() => setUserToToggle(user)}
                      >
                        {savingId === user.id
                          ? "Guardando..."
                          : user.active
                            ? "Desactivar"
                            : "Activar"}
                      </Button>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}

      <ConfirmModal
        show={!!pendingRoleChange}
        title="Confirmar cambio de rol"
        onConfirm={confirmRoleChange}
        onCancel={() => setPendingRoleChange(null)}
      >
        <p className={pendingRoleChange?.role === "super-admin" ? "" : "mb-0"}>
          ¿Estás seguro que querés cambiar el rol del usuario{" "}
          <strong>{pendingRoleChange?.user.email}</strong> a{" "}
          <strong>{pendingRoleChange?.role}</strong>?
        </p>
        {pendingRoleChange?.role === "super-admin" && (
          <div className="alert alert-warning mb-0" role="alert">
            Un super-admin tiene control total: puede cambiar roles y
            desactivar a cualquier usuario, incluido a vos.
          </div>
        )}
      </ConfirmModal>

      <ConfirmModal
        show={!!userToToggle}
        title={userToToggle?.active ? "Desactivar usuario" : "Activar usuario"}
        confirmLabel={userToToggle?.active ? "Desactivar" : "Activar"}
        confirmVariant={userToToggle?.active ? "danger" : "success"}
        onConfirm={confirmToggleActive}
        onCancel={() => setUserToToggle(null)}
      >
        {userToToggle?.active ? (
          <>
            ¿Estás seguro que querés desactivar a{" "}
            <strong>{userToToggle?.email}</strong>? No va a poder iniciar
            sesión hasta que lo vuelvas a activar.
          </>
        ) : (
          <>
            ¿Estás seguro que querés activar a{" "}
            <strong>{userToToggle?.email}</strong>? Va a poder volver a iniciar
            sesión.
          </>
        )}
      </ConfirmModal>
    </div>
  );
};

export default Users;

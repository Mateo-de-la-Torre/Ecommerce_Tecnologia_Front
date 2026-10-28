import { useState, useEffect, useContext } from "react";
import Table from "react-bootstrap/Table";
import Button from "react-bootstrap/Button";
import Badge from "react-bootstrap/Badge";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import { AuthenticationContext } from "../Services/Auth/auth.context";
import { errorToast, successToast } from "../Notification/Notification";
import { ordersApi } from "../Services/api";
import ConfirmModal from "../ConfirmModal/ConfirmModal";

const formatMoney = (value) => `$${Number(value).toLocaleString()}`;
const formatDate = (value) =>
  value ? new Date(value).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "—";

const STATUSES = [
  { value: "pending", label: "Pendiente", bg: "warning" },
  { value: "shipped", label: "Enviada", bg: "info" },
  { value: "delivered", label: "Entregada", bg: "success" },
  { value: "cancelled", label: "Cancelada", bg: "secondary" },
];
const getStatus = (value) =>
  STATUSES.find((s) => s.value === value) ?? STATUSES[0];

const SORTS = {
  newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  oldest: (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
  highest: (a, b) => Number(b.total) - Number(a.total),
  lowest: (a, b) => Number(a.total) - Number(b.total),
};

const Orders = () => {
  const { token } = useContext(AuthenticationContext);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [orderDetail, setOrderDetail] = useState(null);
  const [showDetail, setShowDetail] = useState(false);
  const [pendingStatusChange, setPendingStatusChange] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    ordersApi
      .getAll()
      .then((data) => setOrders(data))
      .catch((err) => errorToast(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  const handleDelete = async () => {
    const order = orderToDelete;
    setOrderToDelete(null);
    setDeletingId(order.id);

    try {
      await ordersApi.remove(order.id);

      setOrders((current) => current.filter((o) => o.id !== order.id));
      successToast("Orden eliminada correctamente.");
    } catch (err) {
      errorToast(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  const confirmStatusChange = async () => {
    const { order, status } = pendingStatusChange;
    setPendingStatusChange(null);
    setUpdatingStatusId(order.id);

    try {
      await ordersApi.updateStatus(order.id, status);
      setOrders((current) =>
        current.map((o) => (o.id === order.id ? { ...o, status } : o)),
      );
      successToast(
        `La orden #${order.id} ahora está "${getStatus(status).label}".`,
      );
    } catch (err) {
      errorToast(err.message);
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const normalizedSearch = search.trim().toLowerCase().replace(/^#/, "");
  const visibleOrders = orders
    .filter(
      (order) =>
        (!normalizedSearch ||
          String(order.id) === normalizedSearch ||
          order.user?.email?.toLowerCase().includes(normalizedSearch) ||
          order.products?.some((p) =>
            p.name.toLowerCase().includes(normalizedSearch),
          )) &&
        (!statusFilter || order.status === statusFilter),
    )
    .sort(SORTS[sort]);

  const totalSold = visibleOrders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total), 0);

  return (
    <div className="container mt-4">
      <h1 className="mb-4">ÓRDENES</h1>
      <p className="text-secondary mb-4">
        Listado de órdenes realizadas por los usuarios.
      </p>

      {loading ? (
        <p>Cargando órdenes...</p>
      ) : orders.length === 0 ? (
        <p className="text-secondary">Todavía no hay órdenes registradas.</p>
      ) : (
        <>
          <div className="row g-2 mb-2">
            <div className="col-md-6">
              <Form.Control
                type="search"
                placeholder="Buscar por N° de orden, email del cliente o producto..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Buscar órdenes"
              />
            </div>
            <div className="col-6 col-md-3">
              <Form.Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filtrar por estado"
              >
                <option value="">Todos los estados</option>
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </Form.Select>
            </div>
            <div className="col-6 col-md-3">
              <Form.Select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="Ordenar órdenes"
              >
                <option value="newest">Más recientes primero</option>
                <option value="oldest">Más antiguas primero</option>
                <option value="highest">Mayor monto primero</option>
                <option value="lowest">Menor monto primero</option>
              </Form.Select>
            </div>
          </div>
          <p className="text-secondary small mb-2">
            {visibleOrders.length} de {orders.length} órdenes · Total vendido
            (sin canceladas): <strong>{formatMoney(totalSold)}</strong>
          </p>

          <Table responsive bordered hover className="align-middle">
            <thead className="table-light">
              <tr>
                <th>N°</th>
                <th>Cliente</th>
                <th>Productos</th>
                <th>Total</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {visibleOrders.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center text-secondary">
                    No hay órdenes que coincidan con la búsqueda.
                  </td>
                </tr>
              )}
              {visibleOrders.map((order) => (
                <tr
                  key={order.id}
                  className={order.status === "cancelled" ? "order-cancelled" : ""}
                >
                  <td>{order.id}</td>
                  <td>{order.user?.email || "—"}</td>
                  <td>
                    <div className="d-flex flex-wrap gap-1">
                      {order.products?.length ? (
                        order.products.map((product) => (
                          <Badge key={product.id} bg="secondary">
                            {product.name} x{product.quantity}
                          </Badge>
                        ))
                      ) : (
                        <span className="text-secondary">Sin productos</span>
                      )}
                    </div>
                  </td>
                  <td>{formatMoney(order.total)}</td>
                  <td>{formatDate(order.createdAt)}</td>
                  <td>
                    <Form.Select
                      size="sm"
                      value={
                        pendingStatusChange?.order.id === order.id
                          ? pendingStatusChange.status
                          : order.status
                      }
                      disabled={updatingStatusId === order.id}
                      onChange={(e) =>
                        e.target.value !== order.status &&
                        setPendingStatusChange({ order, status: e.target.value })
                      }
                      aria-label={`Estado de la orden ${order.id}`}
                      className={`order-status order-status-${order.status}`}
                      style={{ minWidth: "130px" }}
                    >
                      {STATUSES.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </Form.Select>
                  </td>
                  <td>
                    <div className="d-flex gap-2">
                      <Button
                        size="sm"
                        variant="outline-primary"
                        onClick={() => {
                          setOrderDetail(order);
                          setShowDetail(true);
                        }}
                      >
                        Ver detalle
                      </Button>
                      <Button
                        size="sm"
                        variant="outline-danger"
                        disabled={deletingId === order.id}
                        onClick={() => setOrderToDelete(order)}
                      >
                        {deletingId === order.id ? "Eliminando..." : "Eliminar"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}

      <Modal
        show={showDetail}
        onHide={() => setShowDetail(false)}
        centered
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>Orden #{orderDetail?.id}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="mb-1">
            <strong>Cliente:</strong> {orderDetail?.user?.email || "—"}
          </p>
          <p className="mb-1">
            <strong>Fecha:</strong> {formatDate(orderDetail?.createdAt)}
          </p>
          <p className="mb-3">
            <strong>Estado:</strong>{" "}
            {(() => {
              const current = getStatus(
                orders.find((o) => o.id === orderDetail?.id)?.status ??
                  orderDetail?.status,
              );
              return <Badge bg={current.bg}>{current.label}</Badge>;
            })()}
          </p>
          <Table bordered size="sm" className="align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Producto</th>
                <th className="text-end">Cantidad</th>
                <th className="text-end">Precio actual</th>
              </tr>
            </thead>
            <tbody>
              {orderDetail?.products?.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}</td>
                  <td className="text-end">{product.quantity}</td>
                  <td className="text-end">{formatMoney(product.price)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th colSpan={2} className="text-end">
                  Total cobrado
                </th>
                <th className="text-end">{formatMoney(orderDetail?.total ?? 0)}</th>
              </tr>
            </tfoot>
          </Table>
          <p className="text-secondary small mt-2 mb-0">
            Los precios son los actuales del catálogo; el total es el que se
            cobró al momento de la compra.
          </p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowDetail(false)}>
            Cerrar
          </Button>
        </Modal.Footer>
      </Modal>

      <ConfirmModal
        show={!!pendingStatusChange}
        title="Confirmar cambio de estado"
        confirmVariant={
          pendingStatusChange?.status === "cancelled" ? "danger" : "primary"
        }
        onConfirm={confirmStatusChange}
        onCancel={() => setPendingStatusChange(null)}
      >
        <p className={pendingStatusChange?.status === "cancelled" ? "" : "mb-0"}>
          ¿Estás seguro que querés cambiar la orden #
          {pendingStatusChange?.order.id} de{" "}
          <strong>{getStatus(pendingStatusChange?.order.status).label}</strong>{" "}
          a <strong>{getStatus(pendingStatusChange?.status).label}</strong>?
        </p>
        {pendingStatusChange?.status === "cancelled" && (
          <div className="alert alert-warning mb-0" role="alert">
            Una orden cancelada deja de contar en el total vendido.
          </div>
        )}
      </ConfirmModal>

      <ConfirmModal
        show={!!orderToDelete}
        title="Confirmar eliminación"
        confirmLabel="Eliminar"
        confirmVariant="danger"
        onConfirm={handleDelete}
        onCancel={() => setOrderToDelete(null)}
      >
        ¿Querés eliminar la orden #{orderToDelete?.id} de{" "}
        {orderToDelete?.user?.email || "un cliente"}? Esta acción no se puede
        deshacer.
      </ConfirmModal>
    </div>
  );
};

export default Orders;

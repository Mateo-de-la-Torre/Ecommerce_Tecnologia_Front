import { useEffect, useState } from "react";
import { Link } from "react-router";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Spinner from "react-bootstrap/Spinner";
import { ordersApi } from "../Services/api";
import { formatPrice } from "../Utils/format";
import { getStatus, formatDate } from "../Utils/orders";

const STEPS = ["pending", "shipped", "delivered"];

const OrderSteps = ({ status }) => {
  if (status === "cancelled") {
    return <p className="text-secondary small mb-0">Este pedido fue cancelado.</p>;
  }

  const current = STEPS.indexOf(status);

  return (
    <ol className="order-steps" aria-label="Avance del pedido">
      {STEPS.map((step, index) => (
        <li
          key={step}
          className={index <= current ? "order-step done" : "order-step"}
          aria-current={index === current ? "step" : undefined}
        >
          {getStatus(step).customerLabel}
        </li>
      ))}
    </ol>
  );
};

const countItems = (order) =>
  order.products.reduce((sum, product) => sum + product.quantity, 0);

const MyOrders = () => {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState("loading");
  const [expandedId, setExpandedId] = useState(null);

  const loadOrders = () =>
    ordersApi
      .getMine()
      .then((data) => {
        setOrders(data);
        setStatus("ready");
      })
      .catch((error) => {
        console.error(error);
        setStatus("error");
      });

  useEffect(() => {
    loadOrders();
  }, []);

  const retry = () => {
    setStatus("loading");
    loadOrders();
  };

  return (
    <div className="container mt-4 mb-5">
      <h1 className="mb-4">Mis pedidos</h1>

      {status === "loading" && (
        <div className="text-center py-5" role="status">
          <Spinner animation="border" aria-hidden="true" />
          <p className="text-secondary mt-3 mb-0">Cargando tus pedidos...</p>
        </div>
      )}

      {status === "error" && (
        <div className="text-center py-5" role="alert">
          <p className="mb-3">No pudimos cargar tus pedidos. Intentá de nuevo.</p>
          <Button variant="outline-dark" onClick={retry}>
            Reintentar
          </Button>
        </div>
      )}

      {status === "ready" && orders.length === 0 && (
        <div className="text-center text-secondary py-5">
          <p className="mb-3">Todavía no hiciste compras.</p>
          <Link to="/products" className="btn btn-dark">
            Ver productos
          </Link>
        </div>
      )}

      {status === "ready" && orders.length > 0 && (
        <div className="d-flex flex-column gap-3">
          {orders.map((order) => {
            const current = getStatus(order.status);
            const expanded = expandedId === order.id;

            return (
              <Card key={order.id} className="shadow-sm border-0">
                <Card.Body>
                  <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                    <div>
                      <h2 className="h5 mb-1">Pedido #{order.id}</h2>
                      <p className="text-secondary small mb-0">
                        {formatDate(order.createdAt)} · {countItems(order)}{" "}
                        {countItems(order) === 1 ? "artículo" : "artículos"}
                      </p>
                    </div>
                    <div className="text-end">
                      <Badge bg={current.bg} className="mb-1">
                        {current.customerLabel}
                      </Badge>
                      <p className="fw-semibold mb-0">{formatPrice(order.total)}</p>
                    </div>
                  </div>

                  <OrderSteps status={order.status} />

                  <Button
                    variant="link"
                    className="p-0 mt-3"
                    aria-expanded={expanded}
                    aria-controls={`order-detail-${order.id}`}
                    onClick={() => setExpandedId(expanded ? null : order.id)}
                  >
                    {expanded ? "Ocultar detalle" : "Ver detalle"}
                  </Button>

                  {expanded && (
                    <div id={`order-detail-${order.id}`} className="mt-3">
                      <ul className="list-unstyled mb-2">
                        {order.products.map((product) => (
                          <li
                            key={product.id}
                            className="d-flex align-items-center gap-3 py-2 border-top"
                          >
                            <img
                              src={product.image}
                              className="order-product-img rounded"
                            />
                            <div className="flex-grow-1">
                              <Link
                                to={`/products/${product.id}`}
                                className="text-reset"
                              >
                                {product.name}
                              </Link>
                              <p className="text-secondary small mb-0">
                                Cantidad: {product.quantity}
                              </p>
                            </div>
                            <span>{formatPrice(product.price)}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="text-end fw-semibold border-top pt-2 mb-1">
                        Total pagado: {formatPrice(order.total)}
                      </p>
                      <p className="text-secondary small text-end mb-0">
                        Los precios de cada producto son los actuales del catálogo.
                      </p>
                    </div>
                  )}
                </Card.Body>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MyOrders;

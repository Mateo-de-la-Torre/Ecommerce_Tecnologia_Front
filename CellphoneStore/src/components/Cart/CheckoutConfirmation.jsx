import { useState, useContext, useRef } from "react";
import Button from "react-bootstrap/Button";
import Table from "react-bootstrap/Table";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { AuthenticationContext } from "../Services/Auth/auth.context";
import { useCart } from "./UseCart";
import { ordersApi } from "../Services/api";
import { formatPrice } from "../Utils/format";
import CatalogStatus from "../CatalogStatus/CatalogStatus";

const CheckoutConfirmation = ({
  onPurchase,
  productList = [],
  status = "ready",
  onRetry,
}) => {
  const cart = useCart();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const buyNowId = searchParams.get("product");
  const buyNowProduct = buyNowId
    ? productList.find((p) => String(p.id) === buyNowId)
    : null;
  const canBuyNow =
    buyNowProduct && (buyNowProduct.stock == null || buyNowProduct.stock > 0);

  const cartItems = buyNowId
    ? canBuyNow
      ? [{ ...buyNowProduct, quantity: 1 }]
      : []
    : cart.cartItems;
  const itemCount = buyNowId ? cartItems.length : cart.itemCount;
  const totalPrice = buyNowId
    ? cartItems.reduce((sum, item) => sum + Number(item.price) * item.quantity, 0)
    : cart.totalPrice;
  const { token } = useContext(AuthenticationContext);
  const [confirmation, setConfirmation] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [purchaseError, setPurchaseError] = useState("");
  const submittingRef = useRef(false);
  const navigate = useNavigate();

  const goToLogin = () =>
    navigate("/login", {
      state: { from: location.pathname + location.search },
    });

  //chequea que este logueado si tiene token, si no lo está le muestra una alarta y lo redirige a logearse
  const handleConfirmPurchase = async () => {
    if (submittingRef.current) return;

    if (!token) {
      goToLogin();
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setPurchaseError("");

    try {
      //guarda el precio y la lista de producto de la orden a la BDD
      const order = await ordersApi.create(
        cartItems.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
        })),
      );

      //recibe la respuesta del servidor y guarda los datos de la compra confirmada
      setConfirmation({
        orderNumber: order.id,
        items: cartItems,
        itemCount,
        totalPrice: Number(order.total ?? totalPrice),
      });
      if (!buyNowId) cart.clearCart();
      onPurchase?.();
    } catch (error) {
      console.error(error);

      if (error.status === 401) {
        goToLogin();
        return;
      }

      onPurchase?.();
      setPurchaseError(error.message || "No se pudo confirmar la compra");
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="checkout-confirmation">
        <h1 className="mb-4">Compra confirmada</h1>
        <div className="alert alert-success">
          ¡Gracias por tu compra! Tu pedido #{confirmation.orderNumber} se ha
          procesado correctamente.
        </div>

        <div className="mb-4">
          <p className="mb-1">Artículos comprados: {confirmation.itemCount}</p>
          <p className="mb-1">
            Total pagado: {formatPrice(confirmation.totalPrice)}
          </p>
        </div>

        <div className="d-flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => navigate("/my-orders")}>
            Ver mis pedidos
          </Button>
          <Button variant="outline-secondary" onClick={() => navigate("/home")}>
            Volver al inicio
          </Button>
        </div>
      </div>
    );
  }

  if (buyNowId && status !== "ready") {
    return (
      <div className="checkout-confirmation">
        <h1 className="mb-4">Confirmar compra</h1>
        <CatalogStatus status={status} onRetry={onRetry} />
      </div>
    );
  }

  return (
    <div className="checkout-confirmation">
      <h1 className="mb-4">Confirmar compra</h1>

      {cartItems.length === 0 ? (
        buyNowId ? (
          <div className="alert alert-secondary" role="status">
            Este producto no está disponible para comprar.{" "}
            <Link to="/products">Ver todos los productos</Link>
          </div>
        ) : (
          <div className="alert alert-secondary" role="status">
            Tu carrito está vacío. Añade productos antes de confirmar la compra.
          </div>
        )
      ) : (
        <>
          <Table responsive bordered hover className="align-middle">
            <thead className="table-light">
              <tr>
                <th>Producto</th>
                <th>Precio</th>
                <th>Cantidad</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {cartItems.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{formatPrice(item.price)}</td>
                  <td>{item.quantity}</td>
                  <td>{formatPrice(item.price * item.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </Table>

          {purchaseError && (
            <div className="alert alert-danger" role="alert">
              {purchaseError}
            </div>
          )}

          {cartItems.length > 0 && (
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
              <div className="text-end">
                <p className="mb-1">Artículos totales: {itemCount}</p>
                <h4>Total: {formatPrice(totalPrice)}</h4>
              </div>

              <Button
                variant="success"
                onClick={handleConfirmPurchase}
                disabled={submitting}
              >
                {submitting ? "Procesando..." : "Confirmar compra"}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CheckoutConfirmation;

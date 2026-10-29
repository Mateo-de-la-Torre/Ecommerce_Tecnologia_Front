import Button from "react-bootstrap/Button";
import Table from "react-bootstrap/Table";
import { useCart } from "./UseCart";
import { useNavigate } from "react-router";
import { formatPrice } from "../Utils/format";

const CartForm = () => {
  const navigate = useNavigate();
  const {
    cartItems,
    itemCount,
    totalPrice,
    updateQuantity,
    removeFromCart,
    clearCart,
    getMaxQuantity,
    cartNotices,
  } = useCart();

  return (
    <div className="CartForm">
      <h1 className="mb-4">Carrito de Compras</h1>

      {cartNotices.removed.length > 0 && (
        <div className="alert alert-warning" role="alert">
          Se quitaron productos que ya no están disponibles o no tienen stock:{" "}
          {cartNotices.removed.join(", ")}.
        </div>
      )}
      {cartNotices.adjusted.length > 0 && (
        <div className="alert alert-warning" role="alert">
          Se ajustó la cantidad al stock disponible:{" "}
          {cartNotices.adjusted.join(", ")}.
        </div>
      )}

      {cartItems.length === 0 ? (
        <div className="alert alert-secondary" role="status">
          Tu carrito está vacío. Añade productos desde la sección de productos.
        </div>
      ) : (
        <>
          <Table responsive bordered hover className="align-middle">
            <thead className="table-light">
              <tr>
                <th>Producto</th>
                <th>Precio</th>
                <th>Controles / Cantidad</th>
                <th>Subtotal</th>
                <th>Eliminar</th>
              </tr>
            </thead>
            <tbody>
              {cartItems.map((item) => (
                <tr key={item.id}>
                  <td>{item.name}</td>
                  <td>{formatPrice(item.price)}</td>
                  <td>
                    <div className="d-flex gap-2 align-items-center">
                      <Button
                        variant="outline-secondary"
                        size="sm"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                      >
                        -
                      </Button>
                      <span>{item.quantity}</span>
                      <Button
                        variant="outline-secondary"
                        size="sm"
                        disabled={item.quantity >= getMaxQuantity(item)}
                        title={
                          item.quantity >= getMaxQuantity(item)
                            ? `Stock disponible: ${item.stock}`
                            : undefined
                        }
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                      >
                        +
                      </Button>
                    </div>
                  </td>
                  <td>{formatPrice(item.price * item.quantity)}</td>
                  <td>
                    <Button
                      variant="outline-danger"
                      size="sm"
                      onClick={() => removeFromCart(item.id)}
                    >
                      Eliminar
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>

          <div className="d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
            <Button variant="secondary" onClick={clearCart}>
              Vaciar carrito
            </Button>

            <div className="text-end">
              <p className="mb-1">Artículos totales: {itemCount}</p>
              <h4>Total: {formatPrice(totalPrice)}</h4>
            </div>

            <Button
              variant="primary"
              onClick={() => navigate("/cart/checkout")}
            >
              Finalizar compra
            </Button>
          </div>
        </>
      )}
    </div>
  );
};

export default CartForm;

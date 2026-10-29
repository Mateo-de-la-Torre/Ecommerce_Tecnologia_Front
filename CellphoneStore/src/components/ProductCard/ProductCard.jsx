import { useContext } from "react"; 
import { CartContext } from "../Cart/CartContext";
import { AuthenticationContext } from "../Services/Auth/auth.context";
import { canPurchase } from "../Utils/auth";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import { formatPrice } from "../Utils/format";


function ProductCard({ product }) {

  const { addToCart, getMaxQuantity } = useContext(CartContext);
  const { user } = useContext(AuthenticationContext);
  const outOfStock = getMaxQuantity(product) <= 0;
  const isCustomer = canPurchase(user);

  return (
    <Card className="product-card shadow-sm border-0 h-100">
      <Card.Img
        variant="top"
        src={product.image}
        className="product-card-img"
      />

      <Card.Body className="d-flex flex-column">
        {/* Forzamos una altura mínima al título para que si ocupa 2 renglones no desfase todo */}
        <Card.Title style={{ minHeight: "50px" }}>{product.name}</Card.Title>

        {/* FIJAMOS LA ALTURA DE LA DESCRIPCIÓN:
          - height: "75px" (ajusta este número según tus renglones)
          - overflow: "hidden" (evita que el texto se desborde)
        */}
        <Card.Text style={{ height: "75px", overflow: "hidden" }}>
          {product.description}
        </Card.Text>

        <h4 className="mt-auto">{formatPrice(product.price)}</h4>

        {isCustomer ? (
          <Button
            variant="dark"
            disabled={outOfStock}
            onClick={() => addToCart(product)}
          >
            {outOfStock ? "Sin stock" : "Añadir al Carrito"}
          </Button>
        ) : (
          <p className="text-muted small mb-0">
            Stock: {product.stock ?? "—"} · Modo administración
          </p>
        )}
      </Card.Body>
    </Card >
  );
}

export default ProductCard;

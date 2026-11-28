import { useContext } from "react";
import { Link, useNavigate, useParams } from "react-router";
import Button from "react-bootstrap/Button";
import Badge from "react-bootstrap/Badge";
import CatalogStatus from "../CatalogStatus/CatalogStatus";
import { CartContext } from "../Cart/CartContext";
import { useAddToCart } from "../Cart/useAddToCart";
import { AuthenticationContext } from "../Services/Auth/auth.context";
import { canPurchase } from "../Utils/auth";
import { formatPrice } from "../Utils/format";
import { getCategoryLabel } from "../Utils/products";

function AddToCartButton({ product }) {
  const addButton = useAddToCart(product);
  return (
    <Button
      variant={addButton.added ? "success" : "outline-primary"}
      size="lg"
      className="btn-add-to-cart"
      disabled={addButton.disabled}
      onClick={addButton.add}
    >
      {addButton.label}
    </Button>
  );
}

function ProductDetail({ productList, categories = [], status = "ready", onRetry }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getMaxQuantity } = useContext(CartContext);
  const { user } = useContext(AuthenticationContext);
  const product = productList.find((p) => String(p.id) === id);
  const categoryName = product
    ? getCategoryLabel(categories, product.categoryId)
    : "";

  return (
    <div className="container mt-4 mb-5">
      <Link to="/products" className="d-inline-block mb-4 text-decoration-none">
        ← Volver a productos
      </Link>

      <CatalogStatus status={status} onRetry={onRetry}>
        {product ? (
          <div className="row g-4 align-items-start">
            <div className="col-12 col-md-6">
              <img
                src={product.image}
                className="product-detail-img w-100 rounded"
              />
            </div>

            <div className="col-12 col-md-6">
              {categoryName && (
                <Badge bg="secondary" className="mb-2">
                  {categoryName}
                </Badge>
              )}
              <h1 className="h2 fw-bold">{product.name}</h1>
              <p className="fs-3 fw-semibold mb-3">{formatPrice(product.price)}</p>
              <p className="product-detail-description">{product.description}</p>

              {canPurchase(user) ? (
                <>
                  <p className="text-secondary small">
                    {getMaxQuantity(product) > 0
                      ? `Stock disponible: ${product.stock}`
                      : "Sin stock disponible"}
                  </p>
                  <div className="d-flex flex-wrap gap-2">
                    <Button
                      variant="primary"
                      size="lg"
                      disabled={getMaxQuantity(product) <= 0}
                      onClick={() =>
                        navigate(`/cart/checkout?product=${product.id}`)
                      }
                    >
                      Comprar ahora
                    </Button>
                    <AddToCartButton product={product} />
                  </div>
                </>
              ) : (
                <p className="text-muted small mb-0">
                  Stock: {product.stock ?? "—"} · Modo administración
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center text-secondary py-5">
            <p className="mb-3">No encontramos este producto.</p>
            <Link to="/products" className="btn btn-outline-dark">
              Ver todos los productos
            </Link>
          </div>
        )}
      </CatalogStatus>
    </div>
  );
}

export default ProductDetail;

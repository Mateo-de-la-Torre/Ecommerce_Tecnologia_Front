import Spinner from "react-bootstrap/Spinner";
import Button from "react-bootstrap/Button";

const CatalogStatus = ({ status, onRetry, isEmpty, children }) => {
  if (status === "loading") {
    return (
      <div className="text-center py-5" role="status">
        <Spinner animation="border" aria-hidden="true" />
        <p className="text-secondary mt-3 mb-0">Cargando productos...</p>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="text-center py-5" role="alert">
        <p className="mb-3">
          No pudimos cargar los productos. Revisá tu conexión e intentá de
          nuevo.
        </p>
        <Button variant="outline-dark" onClick={onRetry}>
          Reintentar
        </Button>
      </div>
    );
  }

  if (isEmpty) {
    return (
      <p className="text-center text-secondary py-5 mb-0">
        Todavía no hay productos disponibles.
      </p>
    );
  }

  return children;
};

export default CatalogStatus;

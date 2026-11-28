import { useState } from "react";
import Button from "react-bootstrap/Button";
import ProductCard from "../ProductCard/ProductCard";
import ProductFilters from "../ProductFilters/ProductFilters";
import CatalogStatus from "../CatalogStatus/CatalogStatus";
import { filterProducts, EMPTY_FILTERS } from "../Utils/products";

function Products({ productList, categories = [], status = "ready", onRetry }) {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const visibleProducts = filterProducts(productList, filters);

  return (
    <div className="container mt-4">
      <h2 className="mb-4">Productos</h2>

      <CatalogStatus
        status={status}
        onRetry={onRetry}
        isEmpty={productList.length === 0}
      >
        <ProductFilters
          filters={filters}
          onChange={setFilters}
          categories={categories}
          showing={visibleProducts.length}
          total={productList.length}
        />

        {visibleProducts.length === 0 && (
          <div className="text-center text-secondary py-5">
            <p className="mb-2">No encontramos productos con esa búsqueda.</p>
            <Button variant="outline-dark" onClick={() => setFilters(EMPTY_FILTERS)}>
              Ver todos los productos
            </Button>
          </div>
        )}

        <div className="row g-4">
          {visibleProducts.map((product) => (
            <div
              className="col-12 col-sm-6 col-md-4 col-lg-3"
              key={product.id}
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </CatalogStatus>
    </div>
  );
}

export default Products;

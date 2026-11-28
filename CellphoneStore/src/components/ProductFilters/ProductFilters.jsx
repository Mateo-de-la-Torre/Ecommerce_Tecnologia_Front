import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import { SORT_OPTIONS, EMPTY_FILTERS } from "../Utils/products";

const ProductFilters = ({
  filters,
  onChange,
  categories = [],
  showing,
  total,
  searchPlaceholder = "Buscar por nombre...",
  showStatus = false,
}) => {
  const update = (field) => (event) =>
    onChange({ ...filters, [field]: event.target.value });

  const hasFilters = Object.keys(EMPTY_FILTERS).some((key) => filters[key]);

  return (
    <div className="mb-3">
      <div className="row g-2">
        <div className={showStatus ? "col-md-4" : "col-md-6"}>
          <Form.Control
            type="search"
            placeholder={searchPlaceholder}
            value={filters.search}
            onChange={update("search")}
            aria-label="Buscar productos"
          />
        </div>
        <div className="col-6 col-md-3">
          <Form.Select
            value={filters.category}
            onChange={update("category")}
            aria-label="Filtrar por categoría"
          >
            <option value="">Todas las categorías</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Form.Select>
        </div>
        {showStatus && (
          <div className="col-6 col-md-2">
            <Form.Select
              value={filters.status}
              onChange={update("status")}
              aria-label="Filtrar por estado"
            >
              <option value="">Activos e inactivos</option>
              <option value="active">Solo activos</option>
              <option value="inactive">Solo inactivos</option>
            </Form.Select>
          </div>
        )}
        <div className="col-6 col-md-3">
          <Form.Select
            value={filters.sort}
            onChange={update("sort")}
            aria-label="Ordenar productos"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Form.Select>
        </div>
      </div>

      <div className="d-flex align-items-center gap-2 mt-2">
        <span className="text-secondary small">
          Mostrando {showing} de {total} productos
        </span>
        {hasFilters && (
          <Button
            variant="link"
            size="sm"
            className="p-0"
            onClick={() => onChange(EMPTY_FILTERS)}
          >
            Limpiar filtros
          </Button>
        )}
      </div>
    </div>
  );
};

export default ProductFilters;

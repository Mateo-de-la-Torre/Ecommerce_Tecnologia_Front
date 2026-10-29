import { useState, useSyncExternalStore } from "react";
import Button from "react-bootstrap/Button";

import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

import ProductCard from "../ProductCard/ProductCard";

const BREAKPOINTS = [
  { query: "(min-width: 992px)", items: 3 },
  { query: "(min-width: 576px)", items: 2 },
];

const getItemsPerView = () => {
  if (!window.matchMedia) return 3;
  return (
    BREAKPOINTS.find(({ query }) => window.matchMedia(query).matches)?.items ?? 1
  );
};

const subscribeToResize = (callback) => {
  if (!window.matchMedia) return () => {};
  const lists = BREAKPOINTS.map(({ query }) => window.matchMedia(query));
  lists.forEach((list) => list.addEventListener("change", callback));
  return () =>
    lists.forEach((list) => list.removeEventListener("change", callback));
};

function ProductCarousel({ products }) {
  const itemsPerView = useSyncExternalStore(subscribeToResize, getItemsPerView);
  const [startIndex, setStartIndex] = useState(0);

  const maxStart = Math.max(products.length - itemsPerView, 0);
  const start = Math.min(startIndex, maxStart);
  const visibleProducts = products.slice(start, start + itemsPerView);

  const handleNext = () => {
    if (start < maxStart) {
      setStartIndex(start + 1);
    }
  };

  const handlePrev = () => {
    if (start > 0) {
      setStartIndex(start - 1);
    }
  };

  return (
    <div className="product-carousel">
      <Button
        variant="light"
        onClick={handlePrev}
        disabled={start === 0}
        className="rounded-circle flex-shrink-0"
        aria-label="Productos anteriores"
      >
        <FaChevronLeft />
      </Button>

      <div
        className="product-carousel-track"
        style={{ "--items-per-view": itemsPerView }}
      >
        {visibleProducts.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      <Button
        variant="light"
        onClick={handleNext}
        disabled={start >= maxStart}
        className="rounded-circle flex-shrink-0"
        aria-label="Productos siguientes"
      >
        <FaChevronRight />
      </Button>
    </div>
  );
}

export default ProductCarousel;

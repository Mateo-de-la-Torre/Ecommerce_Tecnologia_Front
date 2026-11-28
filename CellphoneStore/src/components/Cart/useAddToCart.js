import { useContext, useEffect, useRef, useState } from "react";
import { CartContext } from "./CartContext";

export const useAddToCart = (product) => {
  const { addToCart, getMaxQuantity, getQuantityInCart } = useContext(CartContext);
  const [added, setAdded] = useState(false);
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const max = getMaxQuantity(product);
  const outOfStock = max <= 0;
  const reachedMax = !outOfStock && (getQuantityInCart?.(product.id) ?? 0) >= max;

  const add = () => {
    if (!addToCart(product)) return;
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 1500);
  };

  const label = outOfStock
    ? "Sin stock"
    : added
      ? "Agregado ✓"
      : reachedMax
        ? "Máximo en el carrito"
        : "Agregar al carrito";

  return { add, label, disabled: outOfStock || reachedMax, added, outOfStock };
};

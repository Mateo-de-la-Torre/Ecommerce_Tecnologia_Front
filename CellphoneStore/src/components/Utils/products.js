export const CATEGORIES = [
  { value: "Cellphones", label: "Celulares" },
  { value: "Accesories", label: "Accesorios" },
];

export const getCategoryLabel = (value) =>
  CATEGORIES.find((c) => c.value === value)?.label || value;

export const SORT_OPTIONS = [
  { value: "", label: "Ordenar: destacados" },
  { value: "name-asc", label: "Nombre: A a Z" },
  { value: "price-asc", label: "Precio: menor a mayor" },
  { value: "price-desc", label: "Precio: mayor a menor" },
];

const SORTS = {
  "name-asc": (a, b) => a.name.localeCompare(b.name, "es"),
  "price-asc": (a, b) => Number(a.price) - Number(b.price),
  "price-desc": (a, b) => Number(b.price) - Number(a.price),
};

export const EMPTY_FILTERS = { search: "", category: "", status: "", sort: "" };

const normalize = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

export const filterProducts = (products, filters, { matchId = false } = {}) => {
  const search = normalize(filters.search);

  const filtered = products.filter(
    (product) =>
      (!search ||
        normalize(product.name).includes(search) ||
        (matchId && String(product.id) === search)) &&
      (!filters.category || product.category === filters.category) &&
      (!filters.status ||
        (filters.status === "active") === Boolean(product.active)),
  );

  const sort = SORTS[filters.sort];
  return sort ? [...filtered].sort(sort) : filtered;
};

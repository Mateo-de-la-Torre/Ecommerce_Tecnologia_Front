export const STATUSES = [
  { value: "pending", label: "Pendiente", customerLabel: "Pendiente", bg: "warning" },
  { value: "shipped", label: "Enviada", customerLabel: "Enviado", bg: "info" },
  { value: "delivered", label: "Entregada", customerLabel: "Entregado", bg: "success" },
  { value: "cancelled", label: "Cancelada", customerLabel: "Cancelado", bg: "secondary" },
];

export const getStatus = (value) =>
  STATUSES.find((s) => s.value === value) ?? STATUSES[0];

export const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString([], { dateStyle: "short", timeStyle: "short" })
    : "—";

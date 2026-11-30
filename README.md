# TechPrecise — Front

E-commerce de tecnología desarrollado en React. Consume la API REST en ASP.NET Core del repositorio [TPI-Programacion4-EcommerTecnologia](https://github.com/EcommerceTecnologia-Org/TPI-Programacion4-EcommerTecnologia).

## Funcionalidades

**Tienda**
- Catálogo con búsqueda, filtros por categoría y precio, y ordenamiento.
- Detalle de producto y carrito con control de stock.
- Checkout y "Mis pedidos" con el estado de cada orden.
- Formulario de contacto, preguntas frecuentes y modo claro/oscuro.

**Administración**
- **Inventario:** alta, edición y activación/desactivación de productos.
- **Categorías:** alta, edición, activación/desactivación (oculta sus productos de la tienda) y eliminación si no tienen productos.
- **Órdenes:** listado, detalle y cambio de estado. Cancelar una orden devuelve el stock.
- **Usuarios** (solo Superadmin): cambio de rol y activación/desactivación.

## Roles

| Rol | Acceso |
|---|---|
| Cliente | Compra y ve sus pedidos |
| Admin | Inventario, Categorías y Órdenes |
| Superadmin | Todo lo anterior y Usuarios |

## Tecnologías

React 19 · Vite · React Router · React Bootstrap · React Toastify · EmailJS · Vitest

## Cómo levantarlo

**Requisitos:** Node.js 20 o superior y el back en C# corriendo.

```bash
cd CellphoneStore
npm install
npm run dev
```

La app queda en `http://localhost:5173`.

Por defecto se conecta a la API en `http://localhost:5211`. Para usar otra URL, creá `CellphoneStore/.env`:

```
VITE_API_URL=http://localhost:5211
```

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción en `dist/` |
| `npm run preview` | Sirve el build localmente |
| `npm run lint` | Revisa el código con ESLint |

## Estructura

```
CellphoneStore/src
├── components/
│   ├── Services/      # Cliente de la API y contexto de autenticación
│   ├── Cart/          # Carrito y checkout
│   ├── Products/      # Catálogo e Inventario
│   ├── Categories/    # Administración de categorías
│   ├── Orders/        # Administración de órdenes
│   ├── Users/         # Administración de usuarios
│   └── ...
├── styles/            # Tema y estilos globales
└── App.jsx            # Rutas y estado global
```

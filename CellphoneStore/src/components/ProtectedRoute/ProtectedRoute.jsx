import { useContext } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { AuthenticationContext } from "../Services/Auth/auth.context";
import { canPurchase } from "../Utils/auth";

// Protege una ruta: exige sesión y, opcionalmente, un rol permitido.
export const ProtectedRoute = ({ allowedRoles, children }) => {
  const { isAuthenticated, user } = useContext(AuthenticationContext);
  const location = useLocation();

  if (!isAuthenticated)
    return (
      <Navigate to="/login" replace state={{ from: location.pathname }} />
    );

  if (allowedRoles && !allowedRoles.includes(user?.role))
    return <Navigate to="/home" replace />;

  return children;
};

export const CustomerRoute = ({ children }) => {
  const { user } = useContext(AuthenticationContext);

  if (!canPurchase(user))
    return (
      <div className="container mt-4">
        <div className="alert alert-info" role="alert">
          Las cuentas de administración no pueden realizar compras. Para
          comprar, iniciá sesión con una cuenta de cliente.
        </div>
        <Link to="/home" className="btn btn-dark">
          Volver al inicio
        </Link>
      </div>
    );

  return children;
};

export const GuestRoute = ({ children }) => {
  const { isAuthenticated } = useContext(AuthenticationContext);
  const location = useLocation();

  if (isAuthenticated)
    return <Navigate to={location.state?.from || "/home"} replace />;

  return children;
};

export default ProtectedRoute;

import { Navbar, Container, Nav, NavDropdown } from "react-bootstrap";
import { FaRegUser } from "react-icons/fa";
import { BiSun, BiMoon } from "react-icons/bi";
import { MdOutlineShoppingCart } from "react-icons/md";
import { useContext, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router";
import { AuthenticationContext } from "../Services/Auth/auth.context";
import { CartContext } from "../Cart/CartContext";
import { canPurchase, getUserDisplay } from "../Utils/auth";
import { useTheme } from "../Services/theme";
import ConfirmModal from "../ConfirmModal/ConfirmModal";

const Header = () => {
  const { user, isAuthenticated, handleUserLogout } = useContext(
    AuthenticationContext,
  );
  const { itemCount } = useContext(CartContext);
  const { theme, toggleTheme } = useTheme();
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const userDisplay = getUserDisplay(user);

  const handleLogout = () => {
    setShowLogoutConfirm(false);
    handleUserLogout();
    navigate("/login");
  };

  return (
    <Navbar expand="lg" className="sticky-top" collapseOnSelect>
      <Container>
        <Navbar.Brand as={Link} to="/home" className="text-primary">
          TECHPRECISE
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="navbar-menu" className="border-0" />

        <Navbar.Collapse id="navbar-menu">
          <Nav className="main-nav mx-auto" activeKey={pathname}>
            {" "}
            {/* mx-auto para centrar los links */}
            <Nav.Link as={NavLink} to="/home" eventKey="/home">Inicio</Nav.Link>
            <Nav.Link as={NavLink} to="/products" eventKey="/products">Productos</Nav.Link>
            {isAuthenticated && user?.role !== "user" && (
              <Nav.Link as={NavLink} to="/orders" eventKey="/orders">Órdenes</Nav.Link>
            )}
            {user?.role === "super-admin" && (
              <Nav.Link as={NavLink} to="/users" eventKey="/users">Usuarios</Nav.Link>
            )}
            {isAuthenticated && user?.role !== "user" && (
              <Nav.Link as={NavLink} to="/inventory" eventKey="/inventory">Inventario</Nav.Link>
            )}
            {isAuthenticated && user?.role !== "user" && (
              <Nav.Link as={NavLink} to="/categories" eventKey="/categories">Categorías</Nav.Link>
            )}
            {canPurchase(user) && (
              <Nav.Link as={NavLink} to="/contact" eventKey="/contact">Contacto</Nav.Link>
            )}
            {canPurchase(user) && (
              <Nav.Link as={NavLink} to="/faq" eventKey="/faq">Preguntas Frecuentes</Nav.Link>
            )}
          </Nav>

          {isAuthenticated ? (
            <Nav className="align-items-center" activeKey={pathname}>
              <NavDropdown
                id="user-menu"
                align="end"
                className="user-menu"
                title={
                  <span className="d-inline-flex align-items-center gap-2">
                    <span className="user-avatar" aria-hidden="true">
                      {userDisplay.initials}
                    </span>
                    {userDisplay.name}
                  </span>
                }
              >
                <NavDropdown.ItemText className="small text-secondary">
                  {user.email}
                </NavDropdown.ItemText>
                {canPurchase(user) && (
                  <NavDropdown.Item
                    as={NavLink}
                    to="/my-orders"
                    eventKey="/my-orders"
                  >
                    Mis pedidos
                  </NavDropdown.Item>
                )}
                <NavDropdown.Item
                  as={NavLink}
                  to="/change-password"
                  eventKey="/change-password"
                >
                  Cambiar contraseña
                </NavDropdown.Item>
                <NavDropdown.Divider />
                <NavDropdown.Item
                  eventKey="logout"
                  onClick={() => setShowLogoutConfirm(true)}
                >
                  Salir
                </NavDropdown.Item>
              </NavDropdown>
            </Nav>
          ) : (
            <Nav.Link
              as={NavLink}
              to="/login"
              eventKey="/login"
              aria-label="Iniciar sesión"
              className="text-body d-flex align-items-center gap-1 p-0"
            >
              <FaRegUser size={24} className="text-secondary" />
            </Nav.Link>
          )}

          {canPurchase(user) && (
          <Nav className="ms-lg-3 mt-2 mt-lg-0" activeKey={pathname}>
            <Nav.Link
              as={NavLink}
              to="/cart"
              eventKey="/cart"
              aria-label="Carrito"
              className="text-body p-0 position-relative"
            >
              <MdOutlineShoppingCart size={24} />
              {itemCount > 0 ? (
                <span
                  key={itemCount}
                  className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger cart-badge-bump"
                  style={{ fontSize: "0.65rem" }}
                >
                  {itemCount}
                </span>
              ) : null}
            </Nav.Link>
          </Nav>
          )}

          <button
            type="button"
            className="theme-toggle btn btn-link text-body p-0 ms-lg-3 mt-2 mt-lg-0"
            onClick={toggleTheme}
            aria-label={
              theme === "dark" ? "Activar modo claro" : "Activar modo oscuro"
            }
            title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
          >
            {theme === "dark" ? <BiSun size={22} /> : <BiMoon size={22} />}
          </button>
        </Navbar.Collapse>
      </Container>

      <ConfirmModal
        show={showLogoutConfirm}
        title="Cerrar sesión"
        confirmLabel="Cerrar sesión"
        confirmVariant="danger"
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutConfirm(false)}
      >
        ¿Estás seguro que querés cerrar sesión?
      </ConfirmModal>
    </Navbar>
  );
};

export default Header;

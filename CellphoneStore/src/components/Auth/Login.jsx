import { useState, useRef, useContext } from "react";
import { Alert, Button, Card, Col, Form, FormGroup, Row } from "react-bootstrap";
import { Link, useLocation, useNavigate } from "react-router";
import { AuthenticationContext } from "../Services/Auth/auth.context";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { authApi } from "../Services/api";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { handleUserLogin, sessionExpired } = useContext(AuthenticationContext);
  const [email, setEmail] = useState(location.state?.email ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({ email: false, password: false });
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const handleEmailChange = (event) => {
    setEmail(event.target.value);
    setErrors({ ...errors, email: false });
    setFormError("");
  };

  const handlePasswordChange = (event) => {
    setPassword(event.target.value);
    setErrors({ ...errors, password: false });
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!email.length || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrors({ email: true, password: false });
      emailRef.current.focus();
      return;
    }

    if (!password.length) {
      setErrors({ email: false, password: true });
      passwordRef.current.focus();
      return;
    }

    try {
      const token = await authApi.login(email, password);

      handleUserLogin(token);

      setErrors({ email: false, password: false });

      navigate(location.state?.from || "/home", { replace: true });

    } catch (error) {
      console.error(error);
      setFormError(error.message || "Error al iniciar sesión");
    }
  };

  return (
    <div
      className="container d-flex justify-content-center align-items-center"
      style={{ minHeight: "100vh" }}
    >
      <Card
        className="shadow border-0"
        style={{
          width: "100%",
          maxWidth: "600px",
          borderRadius: "20px",
          backgroundColor: "var(--auth-card-bg)",
        }}
      >
        <Card.Body className="p-5">
          <div className="text-center mb-5">
            <h2
              className="fw-bold"
              style={{
                color: "var(--bs-emphasis-color)",
                fontSize: "2.2rem",
              }}
            >
              Iniciar Sesión
            </h2>

            <p className="text-muted">
              Accede a tu cuenta para gestionar tus pedidos y productos.
            </p>
          </div>

          {formError ? (
            <Alert variant="danger" role="alert">{formError}</Alert>
          ) : location.state?.passwordChanged ? (
            <Alert variant="success">Tu contraseña se actualizó. Ya podés iniciar sesión.</Alert>
          ) : location.state?.registered ? (
            <Alert variant="success">Tu cuenta se creó correctamente. Ya podés iniciar sesión.</Alert>
          ) : sessionExpired ? (
            <Alert variant="warning">Tu sesión expiró. Volvé a iniciar sesión.</Alert>
          ) : location.state?.from ? (
            <Alert variant="info">Iniciá sesión para continuar.</Alert>
          ) : null}

          <Form onSubmit={handleSubmit} noValidate>
            <FormGroup className="mb-4">
              <Form.Label
                className="fw-bold text-uppercase"
                style={{
                  letterSpacing: "1px",
                  fontSize: "0.9rem",
                }}
              >
                Email
              </Form.Label>

              <Form.Control
                type="email"
                placeholder="correo@ejemplo.com"
                onChange={handleEmailChange}
                ref={emailRef}
                value={email}
                className={errors.email ? "border border-danger" : ""}
                style={{
                  height: "55px",
                  borderRadius: "8px",
                }}
              />

              {errors.email && (
                <p className="text-danger mt-2 mb-0">
                  Debes ingresar un email válido.
                </p>
              )}
            </FormGroup>

            <FormGroup className="mb-4">
              <Form.Label
                className="fw-bold text-uppercase"
                style={{
                  letterSpacing: "1px",
                  fontSize: "0.9rem",
                }}
              >
                Contraseña
              </Form.Label>

              <div className="position-relative">
                <Form.Control
                  type={showPassword ? "text" : "password"}
                  placeholder="Ingresa tu contraseña"
                  onChange={handlePasswordChange}
                  ref={passwordRef}
                  value={password}
                  className={errors.password ? "border border-danger" : ""}
                  style={{
                    height: "55px",
                    borderRadius: "8px",
                    paddingRight: "50px",
                  }}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  aria-pressed={showPassword}
                  style={{
                    background: "none",
                    border: "none",
                    padding: 0,
                    position: "absolute",
                    right: "15px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    cursor: "pointer",
                    color: "var(--bs-secondary-color)",
                    fontSize: "1.1rem",
                  }}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>

              {errors.password && (
                <p className="text-danger mt-2 mb-0">
                  Debes ingresar tu contraseña.
                </p>
              )}

              <div className="text-end mt-2">
                <Link
                  to="/forgot-password"
                  state={{ ...location.state, email }}
                  className="small"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>
            </FormGroup>

            <Button
              type="submit"
              className="w-100 mb-3"
              style={{
                height: "60px",
                background: "var(--auth-button-bg)",
                border: "none",
                borderRadius: "8px",
                fontWeight: "700",
                letterSpacing: "1px",
              }}
            >
              INICIAR SESIÓN →
            </Button>

            <div
              className="text-center mt-4 text-muted"
              style={{ paddingBottom: "10px" }}
            >
              ¿Todavía no te registraste?
            </div>

            <Button
              variant="outline-secondary"
              className="w-100"
              type="button"
              onClick={() => navigate("/register", { state: location.state })}
              style={{
                height: "55px",
                borderRadius: "8px",
              }}
            >
              Crear una cuenta
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </div>
  );
};

export default Login;

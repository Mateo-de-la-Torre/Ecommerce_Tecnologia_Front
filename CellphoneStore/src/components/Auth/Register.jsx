import { useLocation, useNavigate } from "react-router";
import { useState, useRef } from "react";
import { Card, Form, Button } from "react-bootstrap";
import { FaEye, FaEyeSlash } from "react-icons/fa";

import { errorToast, successToast } from "../Notification/Notification";
import { authApi } from "../Services/api";

const Register = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({ email: false, password: false });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const handleEmailChange = (event) => {
    setEmail(event.target.value);
    setErrors({ ...errors, email: false });
  };

  const handlePasswordChange = (event) => {
    setPassword(event.target.value);
    setErrors({ ...errors, password: false });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    if (!email.length || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrors({ email: true, password: false });
      errorToast("Debes ingresar un email válido para registrarte.");
      emailRef.current.focus();
      return;
    }

    if (
      !password.length ||
      password.length < 8 ||
      !/[A-Z]/.test(password) ||
      !/\d/.test(password)
    ) {
      setErrors({ email: false, password: true });
      errorToast(
        "Debes completar la contraseña, mínimo 8 caracteres, una mayúscula y un número.",
      );
      passwordRef.current.focus();
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);

    try {
      await authApi.register(email, password);

      successToast("Usted se ha registrado");
      navigate("/login", { state: location.state });
      
    } catch (error) {
      console.error(error);
      errorToast(error.message);
      submittingRef.current = false;
      setSubmitting(false);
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
              Crear Cuenta
            </h2>

            <p className="text-muted">
              Regístrate para comenzar a gestionar tus pedidos y productos.
            </p>
          </div>

          <Form onSubmit={handleSubmit} noValidate>
            <Form.Group className="mb-4">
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
                value={email}
                onChange={handleEmailChange}
                ref={emailRef}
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
            </Form.Group>

            <Form.Group className="mb-4">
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
                  value={password}
                  onChange={handlePasswordChange}
                  ref={passwordRef}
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
                    zIndex: 10,
                  }}
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>

              {errors.password && (
                <p className="text-danger mt-2 mb-0">
                  Debes completar la contraseña con al menos 8 caracteres, una
                  mayúscula y un número.
                </p>
              )}
            </Form.Group>

            <Button
              type="submit"
              className="w-100 mb-3"
              disabled={submitting}
              style={{
                height: "60px",
                background: "var(--auth-button-bg)",
                border: "none",
                borderRadius: "8px",
                fontWeight: "700",
                letterSpacing: "1px",
              }}
            >
              {submitting ? "REGISTRANDO..." : "REGISTRARSE →"}
            </Button>

            <div
              className="text-center mt-4 text-muted"
              style={{ paddingBottom: "10px" }}
            >
              ¿Ya tienes una cuenta?
            </div>

            <Button
              variant="outline-secondary"
              className="w-100"
              type="button"
              onClick={() => navigate("/login", { state: location.state })}
              style={{
                height: "55px",
                borderRadius: "8px",
              }}
            >
              Iniciar sesión
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </div>
  );
};

export default Register;

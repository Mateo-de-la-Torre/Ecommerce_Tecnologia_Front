import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Alert, Card, Form, Button } from "react-bootstrap";

import { authApi } from "../Services/api";

const ForgotPassword = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { email: initialEmail = "", ...loginState } = location.state ?? {};

  const [email, setEmail] = useState(initialEmail);
  const [emailError, setEmailError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [sent, setSent] = useState(false);
  const submittingRef = useRef(false);
  const emailRef = useRef(null);

  const goToLogin = () => navigate("/login", { state: loginState });

  const handleChange = (event) => {
    setEmail(event.target.value);
    setEmailError(false);
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setEmailError(true);
      emailRef.current.focus();
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await authApi.forgotPassword(email.trim());
      setSent(true);
    } catch (error) {
      setFormError(
        error.status >= 500
          ? "No pudimos enviar el correo. Intentá de nuevo más tarde."
          : error.message,
      );
    } finally {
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
              style={{ color: "var(--bs-emphasis-color)", fontSize: "2.2rem" }}
            >
              Recuperar contraseña
            </h2>
            <p className="text-muted">
              Ingresá el email de tu cuenta y te enviamos un enlace para elegir una contraseña nueva.
            </p>
          </div>

          {sent ? (
            <>
              <Alert variant="success" role="status">
                Si el correo está registrado, te enviamos un enlace para restablecer
                tu contraseña. Revisá también la carpeta de spam. El enlace vence en
                30 minutos.
              </Alert>
              <Button
                type="button"
                className="w-100 mt-3"
                onClick={goToLogin}
                style={{
                  height: "60px",
                  background: "var(--auth-button-bg)",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: "700",
                  letterSpacing: "1px",
                }}
              >
                VOLVER A INICIAR SESIÓN
              </Button>
            </>
          ) : (
            <>
              {formError && (
                <Alert variant="danger" role="alert">{formError}</Alert>
              )}

              <Form onSubmit={handleSubmit} noValidate>
                <Form.Group className="mb-4">
                  <Form.Label
                    htmlFor="forgot-password-email"
                    className="fw-bold text-uppercase"
                    style={{ letterSpacing: "1px", fontSize: "0.9rem" }}
                  >
                    Email
                  </Form.Label>
                  <Form.Control
                    id="forgot-password-email"
                    type="email"
                    autoComplete="email"
                    placeholder="correo@ejemplo.com"
                    value={email}
                    onChange={handleChange}
                    ref={emailRef}
                    className={emailError ? "border border-danger" : ""}
                    aria-invalid={emailError}
                    style={{ height: "55px", borderRadius: "8px" }}
                  />
                  {emailError && (
                    <p className="text-danger mt-2 mb-0">
                      Debes ingresar un email válido.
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
                  {submitting ? "ENVIANDO..." : "ENVIAR"}
                </Button>

                <Button
                  variant="outline-secondary"
                  className="w-100"
                  type="button"
                  onClick={goToLogin}
                  style={{ height: "55px", borderRadius: "8px" }}
                >
                  Volver a iniciar sesión
                </Button>
              </Form>
            </>
          )}
        </Card.Body>
      </Card>
    </div>
  );
};

export default ForgotPassword;

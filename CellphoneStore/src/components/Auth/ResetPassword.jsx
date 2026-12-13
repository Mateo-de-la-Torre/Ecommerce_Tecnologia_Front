import { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { Alert, Card, Form, Button } from "react-bootstrap";
import { FaEye, FaEyeSlash } from "react-icons/fa";

import { authApi } from "../Services/api";

const FIELDS = [
  { name: "newPassword", label: "Nueva contraseña" },
  { name: "confirmPassword", label: "Repetir nueva contraseña" },
];

const initialValues = { newPassword: "", confirmPassword: "" };

const validate = ({ newPassword, confirmPassword }) => {
  if (newPassword.length < 8 || !/[A-Z]/.test(newPassword) || !/\d/.test(newPassword)) {
    return {
      newPassword:
        "La nueva contraseña debe tener al menos 8 caracteres, una mayúscula y un número.",
    };
  }
  if (confirmPassword !== newPassword) {
    return { confirmPassword: "Las contraseñas no coinciden." };
  }
  return {};
};

const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const token = searchParams.get("token") ?? "";
  const validLink = Boolean(email && token);

  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [visible, setVisible] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const submittingRef = useRef(false);
  const inputRefs = useRef({});

  const requestNewLink = () => navigate("/forgot-password", { state: { email } });

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;

    const validationErrors = validate(values);
    const firstInvalid = FIELDS.find((field) => validationErrors[field.name]);
    if (firstInvalid) {
      setErrors(validationErrors);
      inputRefs.current[firstInvalid.name]?.focus();
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await authApi.resetPassword(email, token, values.newPassword);
      navigate("/login", { replace: true, state: { passwordChanged: true, email } });
    } catch (error) {
      setFormError(
        error.status >= 500
          ? "No pudimos actualizar la contraseña. Intentá de nuevo más tarde."
          : error.message,
      );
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
              Restablecer contraseña
            </h2>
            {validLink && (
              <p className="text-muted">
                Elegí una contraseña nueva para {email}. Usá al menos 8 caracteres,
                una mayúscula y un número.
              </p>
            )}
          </div>

          {!validLink ? (
            <Alert variant="danger" role="alert">
              El enlace no es válido. Pedí uno nuevo desde "¿Olvidaste tu contraseña?".
            </Alert>
          ) : (
            <>
              {formError && (
                <Alert variant="danger" role="alert">{formError}</Alert>
              )}

              <Form onSubmit={handleSubmit} noValidate>
                {FIELDS.map((field) => {
                  const id = `reset-password-${field.name}`;
                  const isVisible = Boolean(visible[field.name]);
                  const error = errors[field.name];
                  return (
                    <Form.Group className="mb-4" key={field.name}>
                      <Form.Label
                        htmlFor={id}
                        className="fw-bold text-uppercase"
                        style={{ letterSpacing: "1px", fontSize: "0.9rem" }}
                      >
                        {field.label}
                      </Form.Label>

                      <div className="position-relative">
                        <Form.Control
                          id={id}
                          name={field.name}
                          type={isVisible ? "text" : "password"}
                          autoComplete="new-password"
                          value={values[field.name]}
                          onChange={handleChange}
                          ref={(element) => {
                            inputRefs.current[field.name] = element;
                          }}
                          className={error ? "border border-danger" : ""}
                          aria-invalid={Boolean(error)}
                          style={{ height: "55px", borderRadius: "8px", paddingRight: "50px" }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setVisible((current) => ({ ...current, [field.name]: !isVisible }))
                          }
                          aria-label={isVisible ? "Ocultar contraseña" : "Mostrar contraseña"}
                          aria-pressed={isVisible}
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
                          {isVisible ? <FaEyeSlash /> : <FaEye />}
                        </button>
                      </div>

                      {error && <p className="text-danger mt-2 mb-0">{error}</p>}
                    </Form.Group>
                  );
                })}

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
                  {submitting ? "GUARDANDO..." : "GUARDAR CONTRASEÑA"}
                </Button>
              </Form>
            </>
          )}

          <Button
            variant="outline-secondary"
            className="w-100"
            type="button"
            onClick={requestNewLink}
            style={{ height: "55px", borderRadius: "8px" }}
          >
            Pedir un enlace nuevo
          </Button>
        </Card.Body>
      </Card>
    </div>
  );
};

export default ResetPassword;

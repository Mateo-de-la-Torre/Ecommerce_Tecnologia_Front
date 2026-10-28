import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import Imagen from "../Services/Imagen";

const REDIRECT_SECONDS = 10;

const NotFound = () => {
  const navigate = useNavigate();
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);

  useEffect(() => {
    const interval = setInterval(
      () => setSecondsLeft((s) => Math.max(s - 1, 0)),
      1000,
    );
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (secondsLeft === 0) navigate("/home", { replace: true });
  }, [secondsLeft, navigate]);

  return (
    <div className="container my-5 d-flex flex-column align-items-center justify-content-center min-vh-75">
      <div className="text-center" style={{ maxWidth: "700px" }}>
        <span className="error-background" aria-hidden="true">
          404
        </span>

        <h2 className="error-title">ERROR 404</h2>

        <div className="px-3">
          <p className="text-muted small mb-3">
            Ups... parece que esta página no existe.
          </p>

          <div className="error-line"></div>

          <button className="btn btn-dark" onClick={() => navigate("/home")}>
            Volver al inicio ahora
          </button>

          <p className="text-muted small mt-3 mb-0" aria-live="polite">
            Te llevamos al inicio en {secondsLeft}{" "}
            {secondsLeft === 1 ? "segundo" : "segundos"}...
          </p>
        </div>

        <div className="position-relative mb-4">
          <img
            src={Imagen.img}
            alt="404 Página no encontrada - TechPrecise"
            className="img-fluid"
          />
        </div>
      </div>
    </div>
  );
};

export default NotFound;

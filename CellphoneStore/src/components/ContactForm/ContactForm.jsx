import { useRef, useState } from "react";
import emailjs from "@emailjs/browser";

const ContactForm = () => {
  const [form, setForm] = useState({
    name: "",
    email: "",
    asunto: "",
    message: "",
  });
  const [sending, setSending] = useState(false);
  const [errors, setErrors] = useState({});
  const [sendError, setSendError] = useState("");
  const [sent, setSent] = useState(false);
  const sendingRef = useRef(false);

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
    setErrors({ ...errors, [e.target.name]: undefined });
    setSendError("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (sendingRef.current) return;

    // Validaciones
    const newErrors = {};
    if (form.name.trim().length < 3)
      newErrors.name = "Nombre muy corto (mínimo 3 caracteres)";
    if (!/\S+@\S+\.\S+/.test(form.email)) newErrors.email = "Email inválido";
    if (form.asunto.trim().length < 3)
      newErrors.asunto = "Por favor, ingresa un asunto";
    if (form.message.trim().length < 10)
      newErrors.message = "El mensaje es muy corto (mínimo 10 caracteres)";

    setErrors(newErrors);
    if (Object.keys(newErrors).length) return;

    sendingRef.current = true;
    setSending(true);

    // Envío a EmailJS
    emailjs
      .sendForm(
        "service_76azydl",
        "template_8xfqrzs",
        e.target, // Captura el formulario directamente
        "0E0XEFX7qlZUt2V2R",
      )
      .then(() => {
        setForm({ name: "", email: "", asunto: "", message: "" }); // Resetea el estado
        setSent(true);
      })
      .catch((error) => {
        setSendError("No se pudo enviar el mensaje. Intentá nuevamente.");
        console.error("EmailJS Error:", error);
      })
      .finally(() => {
        sendingRef.current = false;
        setSending(false);
      });
  };

  return (
  <div className="container d-flex flex-column align-items-center mt-5">
    
    
    <h2 className="fw-bold mb-2 text-center" style={{ color: "var(--bs-emphasis-color)", fontSize: "2.2rem" }}>
      Ponte en contacto con nuestros expertos
    </h2>
    <p className="text-center text-muted mb-5" style={{ maxWidth: "600px" }}>
      Resolución técnica inmediata y soporte especializado para hardware de alta precisión.
    </p>
    
    <div className="w-100 contact-card" style={{ maxWidth: "750px" }}>
      {sent ? (
        <div className="text-center py-4" role="status">
          <h3 className="fw-bold mb-3">¡Gracias por escribirnos!</h3>
          <p className="text-muted mb-4">
            Recibimos tu consulta. Te respondemos en menos de 24 horas laborables.
          </p>
          <button type="button" className="btn btn-outline-secondary" onClick={() => setSent(false)}>
            Enviar otra consulta
          </button>
        </div>
      ) : (
      <form onSubmit={handleSubmit} noValidate>
        {sendError && (
          <div className="alert alert-danger" role="alert">{sendError}</div>
        )}
        
        <div className="row">
          <div className="col-md-6 mb-4">
            <label htmlFor="name" className="contact-label">
              Nombre
            </label>
            <input
              type="text"
              id="name"
              name="name" 
              value={form.name}
              onChange={handleChange}
              className={`form-control contact-input${errors.name ? " is-invalid" : ""}`}
              placeholder="Tu nombre completo"
            />
            {errors.name && <div className="invalid-feedback">{errors.name}</div>}
          </div>

          <div className="col-md-6 mb-4">
            <label htmlFor="email" className="contact-label">
              Email
            </label>
            <input
              type="email"
              id="email"
              name="email" 
              value={form.email}
              onChange={handleChange}
              className={`form-control contact-input${errors.email ? " is-invalid" : ""}`}
              placeholder="correo@ejemplo.com"
            />
            {errors.email && <div className="invalid-feedback">{errors.email}</div>}
          </div>
        </div>

        <div className="mb-4">
          <label htmlFor="asunto" className="contact-label">
            Asunto
          </label>
          <input
            type="text"
            id="asunto"
            name="asunto" 
            value={form.asunto}
            onChange={handleChange}
            className={`form-control contact-input${errors.asunto ? " is-invalid" : ""}`}
            placeholder="¿En qué podemos ayudarte?"
          />
          {errors.asunto && <div className="invalid-feedback">{errors.asunto}</div>}
        </div>

        <div className="mb-4">
          <label htmlFor="message" className="contact-label">
            Mensaje
          </label>
          <textarea
            id="message"
            name="message" 
            value={form.message}
            onChange={handleChange}
            className={`form-control contact-input${errors.message ? " is-invalid" : ""}`}
            rows="5"
            placeholder="Describe tu consulta técnica detalladamente..."
          ></textarea>
          {errors.message && <div className="invalid-feedback">{errors.message}</div>}
        </div>

        <button
          type="submit"
          className="btn-contact-submit w-100 d-flex align-items-center justify-content-center gap-2 mb-4"
          disabled={sending}
        >
          {sending ? "Enviando..." : <>Enviar Consulta <span>&rarr;</span></>}
        </button>

        <div className="contact-footer-text d-flex align-items-center gap-2">
          <span>Tiempo de respuesta estimado: menos de 24 horas laborables.</span>
        </div>

      </form>
      )}
    </div>
  </div>
);
};

export default ContactForm;
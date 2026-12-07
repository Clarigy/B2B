import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@mercurjs/vendor/index.css";
import App from "@mercurjs/vendor";

// Español por defecto; el selector de idioma del panel guarda la elección del usuario en "lng".
if (!localStorage.getItem("lng") && !document.cookie.includes("lng=")) {
  localStorage.setItem("lng", "es");
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

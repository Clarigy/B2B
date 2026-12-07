import { model } from "@medusajs/framework/utils"

// Intento de compartir datos de contacto por los canales de la plataforma.
// Guarda el texto original como evidencia para el operador (cláusula de no elusión).
const ContactViolation = model
  .define("contact_violation", {
    id: model.id({ prefix: "cviol" }).primaryKey(),
    actor_type: model.enum(["customer", "seller"]),
    actor_id: model.text(),
    author_id: model.text().nullable(),
    seller_id: model.text().nullable(),
    customer_id: model.text().nullable(),
    context: model.text(),
    context_id: model.text().nullable(),
    kinds: model.json(),
    original_text: model.text(),
    redacted_text: model.text(),
  })
  .indexes([{ on: ["actor_type", "actor_id"], where: "deleted_at IS NULL" }])

export default ContactViolation

import { model } from "@medusajs/framework/utils"

// Aceptación de una versión de los términos de uso por un vendedor o un comprador.
const TermsAcceptance = model
  .define("terms_acceptance", {
    id: model.id({ prefix: "tacc" }).primaryKey(),
    actor_type: model.enum(["customer", "seller"]),
    actor_id: model.text(),
    accepted_by: model.text().nullable(),
    version: model.text(),
    ip: model.text().nullable(),
  })
  .indexes([{ on: ["actor_type", "actor_id", "version"], where: "deleted_at IS NULL" }])

export default TermsAcceptance

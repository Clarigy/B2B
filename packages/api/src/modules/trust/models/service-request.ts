import { model } from "@medusajs/framework/utils"

// Servicios de valor que solo existen dentro de la plataforma, atados a un contrato:
// transporte, crédito sobre la cosecha y seguro de cosecha. El operador los gestiona
// con un aliado (transportador, entidad financiera, aseguradora).
export const SERVICE_TYPES = ["logistics", "credit", "insurance"] as const
export const SERVICE_STATUSES = ["requested", "in_review", "offered", "active", "rejected", "cancelled"] as const

const ServiceRequest = model
  .define("service_request", {
    id: model.id({ prefix: "svc" }).primaryKey(),
    contract_id: model.text(),
    type: model.enum([...SERVICE_TYPES]),
    status: model.enum([...SERVICE_STATUSES]).default("requested"),
    requested_by_type: model.enum(["customer", "seller", "admin"]),
    requested_by_id: model.text(),
    notes: model.text().nullable(),
    provider: model.text().nullable(),
    operator_note: model.text().nullable(),
    metadata: model.json().nullable(),
  })
  .indexes([{ on: ["contract_id"], where: "deleted_at IS NULL" }])

export default ServiceRequest

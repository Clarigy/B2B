import { model } from "@medusajs/framework/utils"
import RequestProposal from "./request-proposal"

// Necesidad de compra publicada por un comprador en el tablero.
export const REQUEST_STATUSES = [
  "open",      // recibe propuestas
  "awarded",   // la cantidad pedida quedó cubierta con propuestas aceptadas
  "closed",    // el comprador la cerró sin cubrirla toda
  "cancelled",
] as const

const PurchaseRequest = model
  .define("purchase_request", {
    id: model.id({ prefix: "preq" }).primaryKey(),
    customer_id: model.text(),
    product_id: model.text().nullable(),
    title: model.text(),
    description: model.text().nullable(),
    quantity: model.number(),
    unit: model.text().default("kg"),
    min_quality: model.text().nullable(),
    target_price_per_unit: model.bigNumber().nullable(),
    currency_code: model.text().default("cop"),
    delivery_window_start: model.dateTime(),
    delivery_window_end: model.dateTime(),
    delivery_location: model.text(),
    expires_at: model.dateTime().nullable(),
    status: model.enum([...REQUEST_STATUSES]).default("open"),
    metadata: model.json().nullable(),
    proposals: model.hasMany(() => RequestProposal, { mappedBy: "request" }),
  })
  .cascades({ delete: ["proposals"] })
  .indexes([
    { on: ["customer_id"], where: "deleted_at IS NULL" },
    { on: ["status"], where: "deleted_at IS NULL" },
  ])

export default PurchaseRequest

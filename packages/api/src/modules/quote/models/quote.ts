import { model } from "@medusajs/framework/utils"
import QuoteMessage from "./quote-message"

// Cotización adaptada del Medusa B2B Starter (MIT) a varios vendedores:
// cada cotización pertenece a un solo vendedor y lleva un pedido borrador con sus artículos.
export const QUOTE_STATUSES = [
  "pending_merchant",   // el vendedor revisa y ajusta precios
  "pending_customer",   // el comprador revisa la oferta
  "accepted",
  "customer_rejected",
  "merchant_rejected",
] as const

const Quote = model
  .define("quote", {
    id: model.id({ prefix: "quo" }).primaryKey(),
    status: model.enum([...QUOTE_STATUSES]).default("pending_merchant"),
    seller_id: model.text(),
    customer_id: model.text(),
    cart_id: model.text(),
    draft_order_id: model.text(),
    order_change_id: model.text(),
    messages: model.hasMany(() => QuoteMessage, { mappedBy: "quote" }),
  })
  .cascades({ delete: ["messages"] })
  .indexes([
    { on: ["seller_id"], where: "deleted_at IS NULL" },
    { on: ["customer_id"], where: "deleted_at IS NULL" },
  ])

export default Quote

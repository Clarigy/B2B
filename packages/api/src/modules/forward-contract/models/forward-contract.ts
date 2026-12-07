import { model } from "@medusajs/framework/utils"
import ContractEvent from "./contract-event"
import EscrowEntry from "./escrow-entry"

export const CONTRACT_STATUSES = [
  "proposed",      // el productor ofrece / el comprador propone
  "accepted",      // ambas partes aceptan términos
  "advance_paid",  // anticipo depositado en garantía
  "in_progress",   // cultivo en curso, reportes de avance
  "delivered",     // entrega verificada (peso y calidad)
  "settled",       // saldo pagado, contrato cerrado
  "cancelled",
  "defaulted",     // incumplimiento: se ejecuta la garantía
] as const

const ForwardContract = model
  .define("forward_contract", {
    id: model.id({ prefix: "fwd" }).primaryKey(),
    seller_id: model.text(),
    customer_id: model.text(),
    product_id: model.text(),
    variant_id: model.text().nullable(),
    quantity: model.number(),
    unit: model.text().default("kg"),
    price_per_unit: model.bigNumber(),
    currency_code: model.text().default("cop"),
    min_quality: model.text().nullable(),
    harvest_window_start: model.dateTime(),
    harvest_window_end: model.dateTime(),
    delivery_location: model.text(),
    advance_percentage: model.float().default(30),
    status: model.enum([...CONTRACT_STATUSES]).default("proposed"),
    delivered_quantity: model.number().nullable(),
    quality_adjustment_pct: model.float().nullable(),
    final_amount: model.bigNumber().nullable(),
    // Comisión escalonada: se fija al crear el contrato según la recurrencia de la pareja.
    commission_rate: model.float().nullable(),
    commission_tier: model.text().nullable(),
    commission_amount: model.bigNumber().nullable(),
    seller_payout: model.bigNumber().nullable(),
    metadata: model.json().nullable(),
    events: model.hasMany(() => ContractEvent, { mappedBy: "contract" }),
    escrow_entries: model.hasMany(() => EscrowEntry, { mappedBy: "contract" }),
  })
  .cascades({ delete: ["events", "escrow_entries"] })
  .indexes([
    { on: ["seller_id"], where: "deleted_at IS NULL" },
    { on: ["customer_id"], where: "deleted_at IS NULL" },
    { on: ["status"], where: "deleted_at IS NULL" },
  ])

// Desde aquí el contrato está aceptado y con el anticipo en garantía: se revelan
// identidad y datos de contacto de la contraparte.
export const CONTACT_REVEAL_STATUSES = ["advance_paid", "in_progress", "delivered", "settled", "defaulted"] as const
export const isContactRevealed = (status: string) => (CONTACT_REVEAL_STATUSES as readonly string[]).includes(status)

export default ForwardContract

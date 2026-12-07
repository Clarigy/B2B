import { model } from "@medusajs/framework/utils"
import ForwardContract from "./forward-contract"

// Movimiento de la cuenta de garantía (escrow) de un contrato. Libro inmutable:
// deposit (entra dinero del comprador), release (sale al cultivador),
// refund (vuelve al comprador), commission (ingreso de la plataforma).
export const ESCROW_TYPES = ["deposit", "release", "refund", "commission"] as const

const EscrowEntry = model.define("forward_contract_escrow_entry", {
  id: model.id({ prefix: "escr" }).primaryKey(),
  type: model.enum([...ESCROW_TYPES]),
  amount: model.bigNumber(),
  note: model.text().nullable(),
  reference: model.text().nullable(),
  contract: model.belongsTo(() => ForwardContract, { mappedBy: "escrow_entries" }),
})

export default EscrowEntry

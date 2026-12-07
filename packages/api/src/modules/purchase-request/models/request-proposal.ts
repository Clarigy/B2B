import { model } from "@medusajs/framework/utils"
import PurchaseRequest from "./purchase-request"

// Propuesta de un cultivador para cubrir (toda o parte de) una necesidad.
export const PROPOSAL_STATUSES = ["pending", "accepted", "rejected", "withdrawn"] as const

const RequestProposal = model
  .define("request_proposal", {
    id: model.id({ prefix: "prop" }).primaryKey(),
    seller_id: model.text(),
    product_id: model.text(),
    quantity: model.number(),
    price_per_unit: model.bigNumber(),
    advance_percentage: model.float().default(30),
    harvest_window_start: model.dateTime(),
    harvest_window_end: model.dateTime(),
    notes: model.text().nullable(),
    status: model.enum([...PROPOSAL_STATUSES]).default("pending"),
    forward_contract_id: model.text().nullable(),
    request: model.belongsTo(() => PurchaseRequest, { mappedBy: "proposals" }),
  })
  .indexes([{ on: ["seller_id"], where: "deleted_at IS NULL" }])

export default RequestProposal

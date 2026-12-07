import { MedusaError } from "@medusajs/framework/utils"
import PurchaseRequestModuleService from "../../modules/purchase-request/service"

export const REQUEST_FIELDS = [
  "id",
  "title",
  "description",
  "status",
  "quantity",
  "unit",
  "min_quality",
  "target_price_per_unit",
  "currency_code",
  "delivery_window_start",
  "delivery_window_end",
  "delivery_location",
  "expires_at",
  "created_at",
  "customer_id",
  "customer.id",
  "customer.email",
  "customer.first_name",
  "customer.last_name",
  "customer.employee.company.name",
  "product.id",
  "product.title",
  "proposals.id",
  "proposals.seller_id",
  "proposals.product_id",
  "proposals.quantity",
  "proposals.price_per_unit",
  "proposals.advance_percentage",
  "proposals.harvest_window_start",
  "proposals.harvest_window_end",
  "proposals.notes",
  "proposals.status",
  "proposals.forward_contract_id",
  "proposals.created_at",
  "proposals.seller.id",
  "proposals.seller.name",
]

export type Viewer = { kind: "admin" } | { kind: "customer" } | { kind: "vendor"; seller_id: string }

/**
 * Agrega lo que falta por cubrir y filtra propuestas según quién mira:
 * un cultivador solo ve las suyas (nunca precios de la competencia).
 */
export const presentRequest = (r: any, viewer: Viewer) => {
  const all = [...(r.proposals ?? [])].sort(
    (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )
  const proposals =
    viewer.kind === "vendor" ? all.filter((p) => p.seller_id === viewer.seller_id) : all
  return {
    ...r,
    remaining_quantity: PurchaseRequestModuleService.remaining(r),
    proposal_count: all.filter((p) => p.status !== "withdrawn").length,
    proposals: proposals.map((p) => ({
      ...p,
      total_amount: Number(p.quantity) * Number(p.price_per_unit),
    })),
  }
}

export const assertRequestFound = (r: unknown, id: string) => {
  if (!r) throw new MedusaError(MedusaError.Types.NOT_FOUND, `Necesidad ${id} no encontrada`)
}

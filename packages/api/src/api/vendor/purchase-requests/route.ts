import type { VendorRequest } from "../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { presentRequest, REQUEST_FIELDS, withReputation } from "../../utils/purchase-requests"

// Tablero: necesidades abiertas de todos los compradores, más las cerradas donde participé.
export const GET = async (req: VendorRequest, res: MedusaResponse) => {
  const sellerId = req.seller_context!.seller_id
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "purchase_request",
    fields: REQUEST_FIELDS,
    pagination: { order: { created_at: "DESC" }, skip: 0, take: 200 },
  })
  const visible = data.filter(
    (r: any) =>
      r.status === "open" || (r.proposals ?? []).some((p: any) => p.seller_id === sellerId)
  )
  const viewer = { kind: "vendor" as const, seller_id: sellerId }
  res.json({
    purchase_requests: await withReputation(req.scope, visible.map((r) => presentRequest(r, viewer)), viewer),
    count: visible.length,
  })
}

import type { VendorRequest } from "../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { assertRequestFound, presentRequest, REQUEST_FIELDS, withReputation } from "../../../utils/purchase-requests"

export const GET = async (req: VendorRequest, res: MedusaResponse) => {
  const sellerId = req.seller_context!.seller_id
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [request] } = await query.graph({
    entity: "purchase_request",
    fields: REQUEST_FIELDS,
    filters: { id: req.params.id },
  })
  const visible =
    request &&
    (request.status === "open" || (request.proposals ?? []).some((p: any) => p.seller_id === sellerId))
  assertRequestFound(visible ? request : null, req.params.id)
  const viewer = { kind: "vendor" as const, seller_id: sellerId }
  const [presented] = await withReputation(req.scope, [presentRequest(request, viewer)], viewer)
  res.json({ purchase_request: presented })
}

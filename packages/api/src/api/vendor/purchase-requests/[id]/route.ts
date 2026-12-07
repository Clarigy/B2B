import type { VendorRequest } from "../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { assertRequestFound, presentRequest, REQUEST_FIELDS } from "../../../utils/purchase-requests"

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
  res.json({ purchase_request: presentRequest(request, { kind: "vendor", seller_id: sellerId }) })
}

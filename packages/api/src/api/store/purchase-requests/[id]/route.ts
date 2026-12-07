import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { assertRequestFound, presentRequest, REQUEST_FIELDS } from "../../../utils/purchase-requests"

export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [request] } = await query.graph({
    entity: "purchase_request",
    fields: REQUEST_FIELDS,
    filters: { id: req.params.id, customer_id: req.auth_context.actor_id },
  })
  assertRequestFound(request, req.params.id)
  res.json({ purchase_request: presentRequest(request, { kind: "customer" }) })
}

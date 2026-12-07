import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { assertRequestFound, presentRequest, REQUEST_FIELDS, withReputation } from "../../../utils/purchase-requests"

export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [request] } = await query.graph({
    entity: "purchase_request",
    fields: REQUEST_FIELDS,
    filters: { id: req.params.id, customer_id: req.auth_context.actor_id },
  })
  assertRequestFound(request, req.params.id)
  const [presented] = await withReputation(req.scope, [presentRequest(request, { kind: "customer" })], { kind: "customer" })
  res.json({ purchase_request: presented })
}

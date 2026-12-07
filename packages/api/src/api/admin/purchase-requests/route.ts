import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { presentRequest, REQUEST_FIELDS } from "../../utils/purchase-requests"

export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "purchase_request",
    fields: REQUEST_FIELDS,
    pagination: { order: { created_at: "DESC" }, skip: 0, take: 200 },
  })
  res.json({ purchase_requests: data.map((r) => presentRequest(r, { kind: "admin" })), count: data.length })
}

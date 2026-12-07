import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createPurchaseRequestWorkflow } from "../../../workflows/purchase-request"
import { presentRequest, REQUEST_FIELDS } from "../../utils/purchase-requests"
import type { StoreCreatePurchaseRequestType } from "./validators"

// Necesidades publicadas por el comprador que inició sesión.
export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "purchase_request",
    fields: REQUEST_FIELDS,
    filters: { customer_id: req.auth_context.actor_id },
    pagination: { order: { created_at: "DESC" }, skip: 0, take: 200 },
  })
  res.json({ purchase_requests: data.map((r) => presentRequest(r, { kind: "customer" })), count: data.length })
}

export const POST = async (
  req: AuthenticatedMedusaRequest<StoreCreatePurchaseRequestType>,
  res: MedusaResponse
) => {
  const { result } = await createPurchaseRequestWorkflow(req.scope).run({
    input: { ...req.validatedBody, customer_id: req.auth_context.actor_id },
  })
  res.status(201).json({ purchase_request: result })
}

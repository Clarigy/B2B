import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createPurchaseRequestWorkflow } from "../../../workflows/purchase-request"
import { presentRequest, REQUEST_FIELDS } from "../../utils/purchase-requests"
import type { StoreCreatePurchaseRequestType } from "./validators"
import { assertTermsAccepted, moderationNotice, screenFields } from "../../utils/trust"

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
  const customerId = req.auth_context.actor_id
  await assertTermsAccepted(req.scope, "customer", customerId)
  // La necesidad es pública para todos los cultivadores: no puede llevar datos de contacto.
  const { body, moderation } = await screenFields(
    req.scope, req.validatedBody, ["title", "description", "delivery_location", "min_quality"],
    { actor_type: "customer", actor_id: customerId, customer_id: customerId, context: "purchase_request" }
  )
  const { result } = await createPurchaseRequestWorkflow(req.scope).run({
    input: { ...body, customer_id: customerId },
  })
  res.status(201).json({ purchase_request: result, moderation: moderationNotice(moderation) })
}

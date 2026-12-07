import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requestService, type CreateServiceRequestType } from "../../../../utils/service-requests"

// El comprador pide transporte, financiación o seguro para este contrato.
export const POST = async (req: AuthenticatedMedusaRequest<CreateServiceRequestType>, res: MedusaResponse) => {
  const customerId = req.auth_context.actor_id
  const service = await requestService(
    req.scope, req.params.id, { customer_id: customerId }, { type: "customer", id: customerId }, req.validatedBody
  )
  res.status(201).json({ service_request: service })
}

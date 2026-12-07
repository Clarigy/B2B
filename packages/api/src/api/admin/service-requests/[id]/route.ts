import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { trust } from "../../../utils/trust"
import type { AdminUpdateServiceRequestType } from "../../../utils/service-requests"

// El operador gestiona la solicitud con un aliado: en revisión, ofertado, activo o rechazado.
export const POST = async (req: AuthenticatedMedusaRequest<AdminUpdateServiceRequestType>, res: MedusaResponse) => {
  const svc = trust(req.scope)
  await svc.retrieveServiceRequest(req.params.id)
  const service_request = await svc.updateServiceRequests({ id: req.params.id, ...req.validatedBody })
  res.json({ service_request })
}

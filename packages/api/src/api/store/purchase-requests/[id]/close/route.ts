import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { setPurchaseRequestStatusWorkflow } from "../../../../../workflows/purchase-request"

// El comprador deja de recibir propuestas. Si nadie ha aceptado nada se cancela; si no, se cierra.
export const POST = async (req: AuthenticatedMedusaRequest<{ cancel?: boolean }>, res: MedusaResponse) => {
  const { result } = await setPurchaseRequestStatusWorkflow(req.scope).run({
    input: {
      id: req.params.id,
      customer_id: req.auth_context.actor_id,
      status: (req.body as any)?.cancel ? "cancelled" : "closed",
    },
  })
  res.json({ purchase_request: result })
}

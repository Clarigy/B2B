import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { acceptRequestProposalWorkflow } from "../../../../../../../workflows/purchase-request"
import { assertTermsAccepted } from "../../../../../../utils/trust"

// El comprador acepta: se crea el contrato a futuro ya aceptado por ambas partes.
export const POST = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  await assertTermsAccepted(req.scope, "customer", req.auth_context.actor_id)
  const { result } = await acceptRequestProposalWorkflow(req.scope).run({
    input: { proposal_id: req.params.proposal_id, customer_id: req.auth_context.actor_id },
  })
  res.json(result)
}

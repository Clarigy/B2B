import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { closeRequestProposalWorkflow } from "../../../../../../../workflows/purchase-request"

export const POST = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const { result } = await closeRequestProposalWorkflow(req.scope).run({
    input: { proposal_id: req.params.proposal_id, status: "rejected", customer_id: req.auth_context.actor_id },
  })
  res.json({ proposal: result })
}

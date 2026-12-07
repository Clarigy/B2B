import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { transitionForwardContractWorkflow } from "../../../../../workflows/forward-contract"
import type { AdminTransitionForwardContractType } from "../../validators"

export const POST = async (
  req: AuthenticatedMedusaRequest<AdminTransitionForwardContractType>,
  res: MedusaResponse<{ forward_contract: any }>
) => {
  const { result } = await transitionForwardContractWorkflow(req.scope).run({
    input: { id: req.params.id, ...req.validatedBody, actor: req.auth_context.actor_id, actor_type: "admin" },
  })
  res.json({ forward_contract: result })
}

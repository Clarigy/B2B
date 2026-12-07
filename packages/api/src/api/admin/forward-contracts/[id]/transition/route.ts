import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { transitionForwardContractWorkflow } from "../../../../../workflows/forward-contract"
import type { TransitionInput } from "../../../../../modules/forward-contract/service"

export async function POST(req: MedusaRequest<TransitionInput>, res: MedusaResponse) {
  const { result } = await transitionForwardContractWorkflow(req.scope).run({
    input: { id: req.params.id, ...req.body, actor: (req as any).auth_context?.actor_id },
  })
  res.json({ forward_contract: result })
}

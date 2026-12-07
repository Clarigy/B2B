import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { transitionForwardContractWorkflow } from "../../../../../workflows/forward-contract"
import { assertFound } from "../../../../utils/forward-contracts"
import { assertTermsAccepted } from "../../../../utils/trust"

import type { StoreTransitionForwardContractType as Body } from "../../validators"

// El comprador acepta o rechaza un contrato que le propuso un cultivador.
export const POST = async (req: AuthenticatedMedusaRequest<Body>, res: MedusaResponse) => {
  const customerId = req.auth_context.actor_id
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [owned] } = await query.graph({
    entity: "forward_contract", fields: ["id"], filters: { id: req.params.id, customer_id: customerId },
  })
  assertFound(owned, req.params.id)
  if (req.validatedBody.to === "accepted") await assertTermsAccepted(req.scope, "customer", customerId)
  const { result } = await transitionForwardContractWorkflow(req.scope).run({
    input: { id: req.params.id, to: req.validatedBody.to, actor: customerId, actor_type: "customer" },
  })
  res.json({ forward_contract: result })
}

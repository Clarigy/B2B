import type { VendorRequest } from "../../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { transitionForwardContractWorkflow } from "../../../../../workflows/forward-contract"
import { assertFound } from "../../../../utils/forward-contracts"
import type { VendorTransitionForwardContractType } from "../../validators"

export const POST = async (
  req: VendorRequest<VendorTransitionForwardContractType>,
  res: MedusaResponse<{ forward_contract: any }>
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [owned] } = await query.graph({
    entity: "forward_contract",
    fields: ["id"],
    filters: { id: req.params.id, seller_id: req.seller_context!.seller_id },
  })
  assertFound(owned, req.params.id)
  const { result } = await transitionForwardContractWorkflow(req.scope).run({
    input: { id: req.params.id, ...req.validatedBody, actor: req.auth_context.actor_id, actor_type: "vendor" },
  })
  res.json({ forward_contract: result })
}

import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { assertFound, CONTRACT_DETAIL_FIELDS, presentContract } from "../../../utils/forward-contracts"

export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [contract] } = await query.graph({
    entity: "forward_contract",
    fields: CONTRACT_DETAIL_FIELDS,
    filters: { id: req.params.id, customer_id: req.auth_context.actor_id },
  })
  assertFound(contract, req.params.id)
  res.json({ forward_contract: await presentContract(req.scope, contract, "customer") })
}

import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { CONTRACT_LIST_FIELDS, forViewer } from "../../utils/forward-contracts"

// Contratos del comprador que inició sesión.
export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "forward_contract",
    fields: CONTRACT_LIST_FIELDS,
    filters: { customer_id: req.auth_context.actor_id },
    pagination: { order: { created_at: "DESC" }, skip: 0, take: 200 },
  })
  res.json({ forward_contracts: data.map((c) => forViewer(c, "customer")), count: data.length })
}

import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import {
  createForwardContractWorkflow,
  CreateForwardContractInput,
} from "../../../workflows/forward-contract"

export async function GET(req: MedusaRequest, res: MedusaResponse) {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "forward_contract",
    fields: ["*", "events.*", "seller.name", "customer.email", "product.title"],
  })
  res.json({ forward_contracts: data })
}

export async function POST(req: MedusaRequest<CreateForwardContractInput>, res: MedusaResponse) {
  const { result } = await createForwardContractWorkflow(req.scope).run({
    input: { ...req.body, actor: (req as any).auth_context?.actor_id },
  })
  res.status(201).json({ forward_contract: result })
}

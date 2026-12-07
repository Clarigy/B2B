import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createForwardContractWorkflow } from "../../../workflows/forward-contract"
import { CONTRACT_LIST_FIELDS, withComputed } from "../../utils/forward-contracts"
import type { AdminCreateForwardContractType } from "./validators"

export const GET = async (
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ forward_contracts: any[]; count: number }>
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "forward_contract",
    fields: CONTRACT_LIST_FIELDS,
    pagination: { order: { created_at: "DESC" }, skip: 0, take: 200 },
  })
  res.json({
    forward_contracts: data.map((c) => withComputed(c, "admin")),
    count: metadata?.count ?? data.length,
  })
}

export const POST = async (
  req: AuthenticatedMedusaRequest<AdminCreateForwardContractType>,
  res: MedusaResponse<{ forward_contract: any }>
) => {
  const { result } = await createForwardContractWorkflow(req.scope).run({
    input: { ...req.validatedBody, actor: req.auth_context.actor_id },
  })
  res.status(201).json({ forward_contract: result })
}

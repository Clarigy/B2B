import type { VendorRequest } from "../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createForwardContractWorkflow } from "../../../workflows/forward-contract"
import { CONTRACT_LIST_FIELDS, forViewer } from "../../utils/forward-contracts"
import { assertTermsAccepted, moderationNotice, screenFields } from "../../utils/trust"
import type { VendorCreateForwardContractType } from "./validators"

type ListResponse = { forward_contracts: any[]; count: number }

// Contratos del vendedor seleccionado (nunca los de otro vendedor).
export const GET = async (req: VendorRequest, res: MedusaResponse<ListResponse>) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "forward_contract",
    fields: CONTRACT_LIST_FIELDS,
    filters: { seller_id: req.seller_context!.seller_id },
    pagination: { order: { created_at: "DESC" }, skip: 0, take: 200 },
  })
  res.json({
    forward_contracts: data.map((c) => forViewer(c, "vendor")),
    count: metadata?.count ?? data.length,
  })
}

// El productor propone un contrato a un comprador sobre uno de sus productos.
export const POST = async (
  req: VendorRequest<VendorCreateForwardContractType>,
  res: MedusaResponse<{ forward_contract: any }>
) => {
  const sellerId = req.seller_context!.seller_id
  await assertTermsAccepted(req.scope, "seller", sellerId)
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: allowed } = await query.graph({
    entity: "product_seller",
    fields: ["product_id"],
    filters: { seller_id: sellerId, product_id: req.validatedBody.product_id },
  })
  if (!allowed.length) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "El producto no pertenece a este vendedor")
  }
  const { body, moderation } = await screenFields(
    req.scope, req.validatedBody, ["delivery_location", "min_quality", "unit"],
    { actor_type: "seller", actor_id: sellerId, author_id: req.auth_context.actor_id, seller_id: sellerId,
      customer_id: req.validatedBody.customer_id, context: "forward_contract" }
  )
  const { result } = await createForwardContractWorkflow(req.scope).run({
    input: { ...body, seller_id: sellerId, actor: req.auth_context.actor_id },
  })
  res.status(201).json({ forward_contract: result, moderation: moderationNotice(moderation) } as any)
}

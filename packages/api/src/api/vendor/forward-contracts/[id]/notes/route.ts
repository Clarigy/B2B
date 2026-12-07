import type { VendorRequest } from "../../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { addForwardContractNoteWorkflow } from "../../../../../workflows/forward-contract"
import { assertFound } from "../../../../utils/forward-contracts"
import type { ForwardContractNoteType } from "../../validators"
import { moderationNotice, screenFields } from "../../../../utils/trust"

export const POST = async (
  req: VendorRequest<ForwardContractNoteType>,
  res: MedusaResponse
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [owned] } = await query.graph({
    entity: "forward_contract",
    fields: ["id", "customer_id"],
    filters: { id: req.params.id, seller_id: req.seller_context!.seller_id },
  })
  assertFound(owned, req.params.id)
  const sellerId = req.seller_context!.seller_id
  const { body, moderation } = await screenFields(req.scope, req.validatedBody, ["note"], {
    actor_type: "seller", actor_id: sellerId, author_id: req.auth_context.actor_id, seller_id: sellerId,
    customer_id: owned.customer_id, context: "forward_contract_note", context_id: req.params.id,
  })
  const { result } = await addForwardContractNoteWorkflow(req.scope).run({
    input: { id: req.params.id, note: body.note, actor: req.auth_context.actor_id },
  })
  res.status(201).json({ event: result, moderation: moderationNotice(moderation) } as any)
}

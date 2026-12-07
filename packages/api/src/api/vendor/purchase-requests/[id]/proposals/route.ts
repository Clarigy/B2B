import type { VendorRequest } from "../../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createRequestProposalWorkflow } from "../../../../../workflows/purchase-request"
import type { VendorCreateProposalType } from "../../validators"
import { assertTermsAccepted, moderationNotice, screenFields } from "../../../../utils/trust"

// El cultivador ofrece cubrir la necesidad con uno de sus productos.
export const POST = async (req: VendorRequest<VendorCreateProposalType>, res: MedusaResponse) => {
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
  const { body, moderation } = await screenFields(req.scope, req.validatedBody, ["notes"], {
    actor_type: "seller", actor_id: sellerId, author_id: req.auth_context.actor_id, seller_id: sellerId,
    context: "request_proposal", context_id: req.params.id,
  })
  const { result } = await createRequestProposalWorkflow(req.scope).run({
    input: { ...body, request_id: req.params.id, seller_id: sellerId },
  })
  res.status(201).json({ proposal: result, moderation: moderationNotice(moderation) })
}

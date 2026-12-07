import type { VendorRequest } from "../../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createRequestProposalWorkflow } from "../../../../../workflows/purchase-request"
import type { VendorCreateProposalType } from "../../validators"

// El cultivador ofrece cubrir la necesidad con uno de sus productos.
export const POST = async (req: VendorRequest<VendorCreateProposalType>, res: MedusaResponse) => {
  const sellerId = req.seller_context!.seller_id
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: allowed } = await query.graph({
    entity: "product_seller",
    fields: ["product_id"],
    filters: { seller_id: sellerId, product_id: req.validatedBody.product_id },
  })
  if (!allowed.length) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "El producto no pertenece a este vendedor")
  }
  const { result } = await createRequestProposalWorkflow(req.scope).run({
    input: { ...req.validatedBody, request_id: req.params.id, seller_id: sellerId },
  })
  res.status(201).json({ proposal: result })
}

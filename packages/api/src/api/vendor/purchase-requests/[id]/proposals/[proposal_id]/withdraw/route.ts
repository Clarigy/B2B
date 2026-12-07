import type { VendorRequest } from "../../../../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { closeRequestProposalWorkflow } from "../../../../../../../workflows/purchase-request"

export const POST = async (req: VendorRequest, res: MedusaResponse) => {
  const { result } = await closeRequestProposalWorkflow(req.scope).run({
    input: { proposal_id: req.params.proposal_id, status: "withdrawn", seller_id: req.seller_context!.seller_id },
  })
  res.json({ proposal: result })
}

import type { VendorRequest } from "../../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { sellerQuoteDecisionWorkflow } from "../../../../../workflows/quote"
import { loadQuote } from "../../../../utils/quotes"

export const POST = async (req: VendorRequest, res: MedusaResponse) => {
  const sellerId = req.seller_context!.seller_id
  await sellerQuoteDecisionWorkflow(req.scope).run({
    input: { quote_id: req.params.id, seller_id: sellerId, actor_id: req.auth_context.actor_id, action: "reject" },
  })
  res.json({ quote: await loadQuote(req.scope, { id: req.params.id, seller_id: sellerId }) })
}

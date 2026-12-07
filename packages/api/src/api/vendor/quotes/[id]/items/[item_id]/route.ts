import type { VendorRequest } from "../../../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { updateQuoteItemWorkflow } from "../../../../../../workflows/quote"
import { loadQuote } from "../../../../../utils/quotes"
import type { VendorUpdateQuoteItemType } from "../../../validators"

// El vendedor ajusta precio unitario y cantidad de un artículo antes de enviar la cotización.
export const POST = async (req: VendorRequest<VendorUpdateQuoteItemType>, res: MedusaResponse) => {
  const sellerId = req.seller_context!.seller_id
  await updateQuoteItemWorkflow(req.scope).run({
    input: { quote_id: req.params.id, seller_id: sellerId, item_id: req.params.item_id, ...req.validatedBody },
  })
  res.json({ quote: await loadQuote(req.scope, { id: req.params.id, seller_id: sellerId }) })
}

import type { VendorRequest } from "../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { loadQuote } from "../../../utils/quotes"

export const GET = async (req: VendorRequest, res: MedusaResponse) => {
  res.json({ quote: await loadQuote(req.scope, { id: req.params.id, seller_id: req.seller_context!.seller_id }) })
}

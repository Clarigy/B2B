import type { VendorRequest } from "../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { loadQuotes } from "../../utils/quotes"

// Solo las cotizaciones del vendedor seleccionado.
export const GET = async (req: VendorRequest, res: MedusaResponse) => {
  const quotes = await loadQuotes(req.scope, { seller_id: req.seller_context!.seller_id })
  res.json({ quotes, count: quotes.length })
}

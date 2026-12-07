import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { loadQuotes } from "../../utils/quotes"

export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const quotes = await loadQuotes(req.scope, {})
  res.json({ quotes, count: quotes.length })
}

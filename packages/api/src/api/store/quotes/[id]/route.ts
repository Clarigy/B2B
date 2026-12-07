import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { loadQuote } from "../../../utils/quotes"

export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  res.json({ quote: await loadQuote(req.scope, { id: req.params.id, customer_id: req.auth_context.actor_id }) })
}

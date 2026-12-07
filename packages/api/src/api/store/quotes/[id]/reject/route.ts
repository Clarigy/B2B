import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { customerQuoteDecisionWorkflow } from "../../../../../workflows/quote"
import { loadQuote } from "../../../../utils/quotes"

export const POST = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const customerId = req.auth_context.actor_id
  await customerQuoteDecisionWorkflow(req.scope).run({
    input: { quote_id: req.params.id, customer_id: customerId, action: "reject" },
  })
  res.json({ quote: await loadQuote(req.scope, { id: req.params.id, customer_id: customerId }) })
}

import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { addQuoteMessageWorkflow } from "../../../../../workflows/quote"
import { loadQuote } from "../../../../utils/quotes"
import type { QuoteMessageBodyType } from "../../validators"

export const POST = async (req: AuthenticatedMedusaRequest<QuoteMessageBodyType>, res: MedusaResponse) => {
  const customerId = req.auth_context.actor_id
  await addQuoteMessageWorkflow(req.scope).run({
    input: {
      quote_id: req.params.id, ...req.validatedBody,
      author_type: "customer", author_id: customerId, owner: { customer_id: customerId },
    },
  })
  res.json({ quote: await loadQuote(req.scope, { id: req.params.id, customer_id: customerId }) })
}

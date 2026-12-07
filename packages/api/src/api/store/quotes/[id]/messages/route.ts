import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { addQuoteMessageWorkflow } from "../../../../../workflows/quote"
import { loadQuote } from "../../../../utils/quotes"
import type { QuoteMessageBodyType } from "../../validators"
import { moderationNotice, screenFields } from "../../../../utils/trust"

export const POST = async (req: AuthenticatedMedusaRequest<QuoteMessageBodyType>, res: MedusaResponse) => {
  const customerId = req.auth_context.actor_id
  const { body, moderation } = await screenFields(req.scope, req.validatedBody, ["text"], {
    actor_type: "customer", actor_id: customerId, customer_id: customerId, context: "quote_message", context_id: req.params.id,
  })
  await addQuoteMessageWorkflow(req.scope).run({
    input: {
      quote_id: req.params.id, ...body,
      author_type: "customer", author_id: customerId, owner: { customer_id: customerId },
    },
  })
  res.json({
    quote: await loadQuote(req.scope, { id: req.params.id, customer_id: customerId }),
    moderation: moderationNotice(moderation),
  })
}

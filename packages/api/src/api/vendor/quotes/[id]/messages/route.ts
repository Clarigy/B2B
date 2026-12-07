import type { VendorRequest } from "../../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { addQuoteMessageWorkflow } from "../../../../../workflows/quote"
import { loadQuote } from "../../../../utils/quotes"
import type { QuoteMessageBodyType } from "../../../../store/quotes/validators"
import { moderationNotice, screenFields } from "../../../../utils/trust"

export const POST = async (req: VendorRequest<QuoteMessageBodyType>, res: MedusaResponse) => {
  const sellerId = req.seller_context!.seller_id
  const { body, moderation } = await screenFields(req.scope, req.validatedBody, ["text"], {
    actor_type: "seller", actor_id: sellerId, author_id: req.auth_context.actor_id, seller_id: sellerId,
    context: "quote_message", context_id: req.params.id,
  })
  await addQuoteMessageWorkflow(req.scope).run({
    input: {
      quote_id: req.params.id, ...body,
      author_type: "seller", author_id: req.auth_context.actor_id, owner: { seller_id: sellerId },
    },
  })
  res.json({
    quote: await loadQuote(req.scope, { id: req.params.id, seller_id: sellerId }),
    moderation: moderationNotice(moderation),
  })
}

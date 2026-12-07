import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { requestQuotesWorkflow } from "../../../workflows/quote"
import { loadQuotes } from "../../utils/quotes"
import type { StoreRequestQuoteType } from "./validators"
import { assertTermsAccepted } from "../../utils/trust"

export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const quotes = await loadQuotes(req.scope, { customer_id: req.auth_context.actor_id })
  res.json({ quotes, count: quotes.length })
}

// Pide cotización del carrito: una por cada vendedor que aparece en él.
export const POST = async (req: AuthenticatedMedusaRequest<StoreRequestQuoteType>, res: MedusaResponse) => {
  await assertTermsAccepted(req.scope, "customer", req.auth_context.actor_id)
  const { result: ids } = await requestQuotesWorkflow(req.scope).run({
    input: { cart_id: req.validatedBody.cart_id, customer_id: req.auth_context.actor_id },
  })
  const quotes = await loadQuotes(req.scope, { id: ids }, true)
  res.status(201).json({ quotes })
}

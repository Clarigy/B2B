import { z } from "zod"

export const StoreRequestQuote = z.object({ cart_id: z.string() })
export type StoreRequestQuoteType = z.infer<typeof StoreRequestQuote>

export const QuoteMessageBody = z.object({ text: z.string().min(1), item_id: z.string().optional() })
export type QuoteMessageBodyType = z.infer<typeof QuoteMessageBody>

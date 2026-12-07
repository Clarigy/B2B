import { z } from "zod"

export const VendorUpdateQuoteItem = z.object({
  quantity: z.number().int().positive(),
  unit_price: z.number().min(0),
})
export type VendorUpdateQuoteItemType = z.infer<typeof VendorUpdateQuoteItem>

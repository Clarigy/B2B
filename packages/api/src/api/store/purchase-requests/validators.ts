import { z } from "zod"

export const StoreCreatePurchaseRequest = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  product_id: z.string().optional(),
  quantity: z.number().positive(),
  unit: z.string().min(1).default("kg"),
  min_quality: z.string().optional(),
  target_price_per_unit: z.number().positive().optional(),
  currency_code: z.string().default("cop"),
  delivery_window_start: z.string(),
  delivery_window_end: z.string(),
  delivery_location: z.string().min(1),
  expires_at: z.string().optional(),
})
export type StoreCreatePurchaseRequestType = z.infer<typeof StoreCreatePurchaseRequest>

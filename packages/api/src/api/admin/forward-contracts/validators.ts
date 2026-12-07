import { z } from "zod"

export const AdminCreateForwardContract = z.object({
  seller_id: z.string(),
  customer_id: z.string(),
  product_id: z.string(),
  quantity: z.number().positive(),
  unit: z.string().min(1),
  price_per_unit: z.number().positive(),
  currency_code: z.string().default("cop"),
  min_quality: z.string().optional(),
  harvest_window_start: z.string(),
  harvest_window_end: z.string(),
  delivery_location: z.string().min(1),
  advance_percentage: z.number().min(0).max(100).default(30),
})
export type AdminCreateForwardContractType = z.infer<typeof AdminCreateForwardContract>

export const AdminTransitionForwardContract = z.object({
  to: z.enum(["accepted", "advance_paid", "in_progress", "delivered", "settled", "cancelled", "defaulted"]),
  note: z.string().optional(),
  delivered_quantity: z.number().nonnegative().optional(),
  quality_adjustment_pct: z.number().min(-100).max(100).optional(),
  escrow_resolution: z.enum(["refund_buyer", "release_seller"]).optional(),
})
export type AdminTransitionForwardContractType = z.infer<typeof AdminTransitionForwardContract>

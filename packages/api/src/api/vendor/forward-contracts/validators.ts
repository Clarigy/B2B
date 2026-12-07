import { z } from "zod"

export const VendorCreateForwardContract = z.object({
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
export type VendorCreateForwardContractType = z.infer<typeof VendorCreateForwardContract>

export const VendorTransitionForwardContract = z.object({
  to: z.enum(["cancelled", "in_progress"]),
  note: z.string().optional(),
})
export type VendorTransitionForwardContractType = z.infer<typeof VendorTransitionForwardContract>

export const ForwardContractNote = z.object({ note: z.string().min(1) })
export type ForwardContractNoteType = z.infer<typeof ForwardContractNote>

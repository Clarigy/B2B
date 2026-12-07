import { z } from "zod"

export const VendorCreateProposal = z.object({
  product_id: z.string(),
  quantity: z.number().positive(),
  price_per_unit: z.number().positive(),
  advance_percentage: z.number().min(0).max(100).default(30),
  harvest_window_start: z.string(),
  harvest_window_end: z.string(),
  notes: z.string().optional(),
})
export type VendorCreateProposalType = z.infer<typeof VendorCreateProposal>

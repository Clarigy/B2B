import { z } from "zod"

export const StoreTransitionForwardContract = z.object({
  to: z.enum(["accepted", "cancelled"]),
})
export type StoreTransitionForwardContractType = z.infer<typeof StoreTransitionForwardContract>

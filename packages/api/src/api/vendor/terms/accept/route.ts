import type { VendorRequest } from "../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { acceptTerms } from "../../../utils/terms"

export const POST = async (req: VendorRequest, res: MedusaResponse) => {
  res.json(await acceptTerms(req.scope, "seller", req.seller_context!.seller_id, req.auth_context.actor_id, req.ip ?? null))
}

import type { VendorRequest } from "../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { termsPayload } from "../../utils/terms"

// Términos de uso vigentes y si este vendedor ya los aceptó.
export const GET = async (req: VendorRequest, res: MedusaResponse) => {
  res.json(await termsPayload(req.scope, "seller", req.seller_context!.seller_id))
}

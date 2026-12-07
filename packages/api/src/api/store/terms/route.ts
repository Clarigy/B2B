import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { termsPayload } from "../../utils/terms"

export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  res.json(await termsPayload(req.scope, "customer", req.auth_context.actor_id))
}

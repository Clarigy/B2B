import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { acceptTerms } from "../../../utils/terms"

export const POST = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const id = req.auth_context.actor_id
  res.json(await acceptTerms(req.scope, "customer", id, id, req.ip ?? null))
}

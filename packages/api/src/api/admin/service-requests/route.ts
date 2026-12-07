import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { trust } from "../../utils/trust"

// Solicitudes de transporte, crédito y seguro de todos los contratos.
export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const filters: Record<string, unknown> = {}
  if (typeof req.query.status === "string") filters.status = req.query.status
  const [service_requests, count] = await trust(req.scope).listAndCountServiceRequests(filters, {
    order: { created_at: "DESC" }, take: 200,
  })
  res.json({ service_requests, count })
}

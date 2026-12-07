import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

type Buyer = { customer_id: string; email: string; company_name: string | null }

// Compradores registrados como empleados de una empresa (módulo company).
export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse<{ buyers: Buyer[] }>) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "employee",
    fields: ["id", "company.name", "customer.id", "customer.email"],
  })
  const buyers = (data as any[])
    .filter((e) => e.customer?.id)
    .map((e) => ({ customer_id: e.customer.id, email: e.customer.email, company_name: e.company?.name ?? null }))
  res.json({ buyers })
}

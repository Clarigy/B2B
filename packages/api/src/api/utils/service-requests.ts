import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { z } from "zod"
import { trust } from "./trust"

export const CreateServiceRequest = z.object({
  type: z.enum(["logistics", "credit", "insurance"]),
  notes: z.string().optional(),
})
export type CreateServiceRequestType = z.infer<typeof CreateServiceRequest>

export const AdminUpdateServiceRequest = z.object({
  status: z.enum(["requested", "in_review", "offered", "active", "rejected", "cancelled"]).optional(),
  provider: z.string().optional(),
  operator_note: z.string().optional(),
})
export type AdminUpdateServiceRequestType = z.infer<typeof AdminUpdateServiceRequest>

// Los servicios se piden sobre contratos vivos: aceptados y todavía sin liquidar.
const SERVICE_STATUSES = ["accepted", "advance_paid", "in_progress", "delivered"]

export const requestService = async (
  scope: any,
  contract_id: string,
  owner: { seller_id?: string; customer_id?: string },
  by: { type: "seller" | "customer"; id: string },
  input: CreateServiceRequestType
) => {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [c] } = await query.graph({
    entity: "forward_contract",
    fields: ["id", "status", "seller_id", "customer_id"],
    filters: { id: contract_id, ...owner },
  })
  if (!c) throw new MedusaError(MedusaError.Types.NOT_FOUND, `Contrato ${contract_id} no encontrado`)
  if (!SERVICE_STATUSES.includes(c.status)) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Los servicios se piden sobre contratos aceptados y sin liquidar")
  }
  const svc = trust(scope)
  const [open] = await svc.listServiceRequests({
    contract_id, type: input.type, status: ["requested", "in_review", "offered", "active"],
  } as any)
  if (open) throw new MedusaError(MedusaError.Types.DUPLICATE_ERROR, "Ya hay una solicitud de este servicio en curso")
  const screened = await svc.screen(input.notes ?? "", {
    actor_type: by.type, actor_id: by.id, seller_id: c.seller_id, customer_id: c.customer_id,
    context: "service_request", context_id: contract_id,
  })
  return svc.createServiceRequests({
    contract_id, type: input.type, requested_by_type: by.type, requested_by_id: by.id,
    notes: input.notes ? screened.text : null,
  })
}

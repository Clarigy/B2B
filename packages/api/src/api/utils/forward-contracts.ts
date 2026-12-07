import { MedusaError } from "@medusajs/framework/utils"
import ForwardContractModuleService, {
  allowedTransitions,
  ContractActorType,
} from "../../modules/forward-contract/service"

export const CONTRACT_LIST_FIELDS = [
  "id",
  "status",
  "quantity",
  "unit",
  "price_per_unit",
  "currency_code",
  "harvest_window_start",
  "harvest_window_end",
  "advance_percentage",
  "created_at",
  "seller.id",
  "seller.name",
  "customer.id",
  "customer.email",
  "customer.employee.company.name",
  "product.id",
  "product.title",
]

export const CONTRACT_DETAIL_FIELDS = [
  ...CONTRACT_LIST_FIELDS,
  "min_quality",
  "delivery_location",
  "delivered_quantity",
  "quality_adjustment_pct",
  "final_amount",
  "seller_id",
  "events.id",
  "events.from_status",
  "events.to_status",
  "events.note",
  "events.actor",
  "events.data",
  "events.created_at",
]

// Agrega montos calculados y las acciones disponibles para quien consulta.
export const withComputed = (c: any, actorType: ContractActorType) => {
  const { total, advance } = ForwardContractModuleService.amounts(c)
  const final = c.final_amount != null ? Number(c.final_amount) : null
  return {
    ...c,
    total_amount: total,
    advance_amount: advance,
    balance_due: final != null ? final - advance : null,
    allowed_transitions: allowedTransitions(c.status, actorType),
    events: c.events
      ? [...c.events].sort(
          (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )
      : undefined,
  }
}

export const assertFound = (c: unknown, id: string) => {
  if (!c) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Contrato ${id} no encontrado`)
  }
}

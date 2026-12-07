import { MedusaError } from "@medusajs/framework/utils"
import ForwardContractModuleService, {
  allowedTransitions,
  ContractActorType,
  escrowSummary,
} from "../../modules/forward-contract/service"
import { isContactRevealed } from "../../modules/forward-contract/models/forward-contract"
import { commissionOn } from "../../modules/forward-contract/commission"
import { FORWARD_CONTRACT_MODULE } from "../../modules/forward-contract"
import { loadBuyerContact, loadSellerContact, maskCustomer, trust } from "./trust"
import { loadReputation } from "./reputation"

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
  "commission_rate",
  "commission_tier",
  "created_at",
  "seller_id",
  "customer_id",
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
  "commission_amount",
  "seller_payout",
  "escrow_entries.id",
  "escrow_entries.type",
  "escrow_entries.amount",
  "escrow_entries.note",
  "escrow_entries.created_at",
  "events.id",
  "events.from_status",
  "events.to_status",
  "events.note",
  "events.actor",
  "events.data",
  "events.created_at",
]

// Agrega montos calculados y las acciones disponibles para quien consulta.
export const withComputed = (c: any, actorType: ContractActorType): Record<string, any> => {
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

/** Para listas: el vendedor ve al comprador con un alias hasta que el contrato se paga. */
export const forViewer = (c: any, actorType: ContractActorType): Record<string, any> => {
  const computed = withComputed(c, actorType)
  const revealed = isContactRevealed(c.status)
  if (actorType === "vendor" && !revealed) computed.customer = maskCustomer(c.customer)
  return { ...computed, contact_revealed: revealed }
}

/**
 * Detalle completo según quién mira: comisión, garantía, reputación de la contraparte,
 * servicios y, solo si el contrato ya está pagado, los datos de contacto.
 */
export const presentContract = async (scope: any, c: any, actorType: ContractActorType) => {
  const base = forViewer(c, actorType)
  const revealed = base.contact_revealed
  // Contratos anteriores a la comisión escalonada: se estima con la tarifa vigente de la pareja.
  const contracts: ForwardContractModuleService = scope.resolve(FORWARD_CONTRACT_MODULE)
  const rate =
    c.commission_rate != null
      ? Number(c.commission_rate)
      : (await contracts.commissionForPair(c.seller_id, c.customer_id)).rate
  const estimateOn = c.final_amount != null ? Number(c.final_amount) : base.total_amount
  const estimate = commissionOn(estimateOn, rate)
  const services = await trust(scope).listServiceRequests({ contract_id: c.id }, { order: { created_at: "DESC" } })

  const out: Record<string, any> = {
    ...base,
    commission: {
      rate,
      tier: c.commission_tier ?? null,
      amount: c.commission_amount != null ? Number(c.commission_amount) : estimate.commission_amount,
      seller_payout: c.seller_payout != null ? Number(c.seller_payout) : estimate.seller_payout,
      final: c.commission_amount != null,
    },
    escrow: {
      ...escrowSummary(c.escrow_entries ?? []),
      entries: [...(c.escrow_entries ?? [])].sort(
        (a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      ),
    },
    services,
  }
  delete out.escrow_entries

  if (actorType === "vendor") {
    out.counterparty_reputation = await loadReputation(scope, "customer", c.customer_id)
    out.counterparty_contact = revealed ? await loadBuyerContact(scope, c.customer_id) : null
  } else if (actorType === "customer") {
    out.counterparty_reputation = await loadReputation(scope, "seller", c.seller_id)
    out.counterparty_contact = revealed ? await loadSellerContact(scope, c.seller_id) : null
  } else {
    out.seller_reputation = await loadReputation(scope, "seller", c.seller_id)
    out.buyer_reputation = await loadReputation(scope, "customer", c.customer_id)
    out.seller_contact = await loadSellerContact(scope, c.seller_id)
    out.buyer_contact = await loadBuyerContact(scope, c.customer_id)
  }
  return out
}

export const assertFound = (c: unknown, id: string) => {
  if (!c) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Contrato ${id} no encontrado`)
  }
}

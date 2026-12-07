import { MedusaError, MedusaService } from "@medusajs/framework/utils"
import ForwardContract from "./models/forward-contract"
import ContractEvent from "./models/contract-event"
import EscrowEntry from "./models/escrow-entry"
import { commissionOn, tierFor } from "./commission"

type Status = (typeof import("./models/forward-contract").CONTRACT_STATUSES)[number]

// Transiciones permitidas del ciclo de vida.
export const TRANSITIONS: Record<Status, Status[]> = {
  proposed: ["accepted", "cancelled"],
  accepted: ["advance_paid", "cancelled"],
  advance_paid: ["in_progress", "defaulted"],
  in_progress: ["delivered", "defaulted"],
  delivered: ["settled"],
  settled: [],
  cancelled: [],
  defaulted: [],
}

// Quién puede hacer cada transición. El operador (admin) puede todas;
// el vendedor solo las que dependen de él.
export type ContractActorType = "admin" | "vendor" | "customer"
export const ACTOR_TRANSITIONS: Record<ContractActorType, Partial<Record<Status, Status[]>>> = {
  admin: TRANSITIONS,
  vendor: {
    proposed: ["cancelled"],
    advance_paid: ["in_progress"],
  },
  // El comprador acepta o rechaza lo que le proponen.
  customer: {
    proposed: ["accepted", "cancelled"],
  },
}

export const allowedTransitions = (status: Status, actorType: ContractActorType): Status[] =>
  ACTOR_TRANSITIONS[actorType][status] ?? []

export type TransitionInput = {
  to: Status
  actor?: string
  note?: string
  delivered_quantity?: number
  quality_adjustment_pct?: number
  // Solo al marcar incumplimiento: a quién va lo que está en garantía.
  escrow_resolution?: "refund_buyer" | "release_seller"
}

type EscrowDraft = { type: "deposit" | "release" | "refund" | "commission"; amount: number; note: string }

export const escrowSummary = (entries: { type: string; amount: any }[] = []) => {
  const sum = (t: string) => entries.filter((e) => e.type === t).reduce((s, e) => s + Number(e.amount), 0)
  const deposited = sum("deposit")
  const released = sum("release")
  const refunded = sum("refund")
  const commission = sum("commission")
  return { deposited, released_to_seller: released, refunded_to_buyer: refunded, commission, held: deposited - released - refunded - commission }
}

class ForwardContractModuleService extends MedusaService({
  ForwardContract,
  ContractEvent,
  EscrowEntry,
}) {
  /** Tarifa que aplica a un contrato nuevo entre esta pareja, según sus contratos liquidados. */
  async commissionForPair(seller_id: string, customer_id: string) {
    const [, settled] = await this.listAndCountForwardContracts({ seller_id, customer_id, status: "settled" })
    return tierFor(settled)
  }

  static amounts(c: { quantity: number; price_per_unit: any; advance_percentage: number }) {
    const total = Number(c.quantity) * Number(c.price_per_unit)
    const advance = Math.round((total * c.advance_percentage) / 100)
    return { total, advance }
  }

  static settlement(c: any, delivered: number, qualityPct: number) {
    const gross = delivered * Number(c.price_per_unit)
    const final_amount = Math.round(gross * (1 + qualityPct / 100))
    const { advance } = ForwardContractModuleService.amounts(c)
    return { final_amount, balance_due: final_amount - advance }
  }

  async transition(id: string, input: TransitionInput, actorType: ContractActorType = "admin") {
    const contract = await this.retrieveForwardContract(id)
    const from = contract.status as Status
    if (!allowedTransitions(from, actorType).includes(input.to)) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `Transición no permitida: ${from} -> ${input.to}`
      )
    }
    const update: Record<string, unknown> = { id, status: input.to }
    let data: Record<string, unknown> | null = null

    const escrow: EscrowDraft[] = []

    if (input.to === "delivered") {
      if (input.delivered_quantity == null) {
        throw new MedusaError(MedusaError.Types.INVALID_DATA, "delivered_quantity es obligatorio al entregar")
      }
      const q = input.quality_adjustment_pct ?? 0
      const s = ForwardContractModuleService.settlement(contract, input.delivered_quantity, q)
      Object.assign(update, {
        delivered_quantity: input.delivered_quantity,
        quality_adjustment_pct: q,
        final_amount: s.final_amount,
      })
      data = s
    }
    if (input.to === "advance_paid") {
      data = ForwardContractModuleService.amounts(contract)
      escrow.push({ type: "deposit", amount: data.advance as number, note: "Anticipo depositado en garantía" })
    }
    if (input.to === "settled") {
      // Liquidación: el comprador completa el saldo, se libera al cultivador y se cobra la comisión.
      const entries = await this.listEscrowEntries({ contract_id: id } as any)
      const { held } = escrowSummary(entries)
      const final = Number(contract.final_amount ?? 0)
      const rate =
        contract.commission_rate ?? (await this.commissionForPair(contract.seller_id, contract.customer_id)).rate
      const { commission_amount, seller_payout } = commissionOn(final, rate)
      if (final > held) escrow.push({ type: "deposit", amount: final - held, note: "Saldo depositado por el comprador" })
      if (held > final) escrow.push({ type: "refund", amount: held - final, note: "Excedente del anticipo devuelto al comprador" })
      if (commission_amount > 0) escrow.push({ type: "commission", amount: commission_amount, note: `Comisión de la plataforma (${rate}%)` })
      if (seller_payout > 0) escrow.push({ type: "release", amount: seller_payout, note: "Pago liberado al cultivador" })
      Object.assign(update, { commission_rate: rate, commission_amount, seller_payout })
      data = { final_amount: final, commission_rate: rate, commission_amount, seller_payout }
    }
    if (input.to === "defaulted") {
      const entries = await this.listEscrowEntries({ contract_id: id } as any)
      const { held } = escrowSummary(entries)
      const toSeller = input.escrow_resolution === "release_seller"
      if (held > 0) {
        escrow.push(
          toSeller
            ? { type: "release", amount: held, note: "Garantía ejecutada a favor del cultivador" }
            : { type: "refund", amount: held, note: "Garantía devuelta al comprador" }
        )
      }
      data = { held, escrow_resolution: toSeller ? "release_seller" : "refund_buyer" }
    }

    const updated = await this.updateForwardContracts(update)
    await this.createContractEvents({
      contract_id: id,
      from_status: from,
      to_status: input.to,
      actor: input.actor ?? null,
      note: input.note ?? null,
      data,
    })
    if (escrow.length) {
      await this.createEscrowEntries(escrow.map((e) => ({ ...e, contract_id: id })) as any)
    }
    return updated
  }

  // Nota de seguimiento sin cambio de estado (avance del cultivo, novedades).
  async addNote(id: string, note: string, actor?: string) {
    const contract = await this.retrieveForwardContract(id)
    return await this.createContractEvents({
      contract_id: id,
      from_status: contract.status,
      to_status: contract.status,
      actor: actor ?? null,
      note,
    })
  }
}

export default ForwardContractModuleService

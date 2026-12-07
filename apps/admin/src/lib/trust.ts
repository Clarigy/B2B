import { toast } from "@medusajs/ui"

export type ReputationLevel = "new" | "bronze" | "silver" | "gold"

export type Reputation = {
  level: ReputationLevel
  settled: number
  defaulted: number
  active: number
  completion_rate: number | null
  on_time_rate: number | null
  avg_quality_adjustment: number | null
  volume: number
}

export type CommissionInfo = {
  tier: string
  rate: number
  settled_together: number
  next_tier: { tier: string; rate: number; contracts_to_go: number } | null
}

export type ContractCommission = {
  rate: number
  tier: string | null
  amount: number
  seller_payout: number
  final: boolean
}

export type EscrowEntry = {
  id: string
  type: "deposit" | "release" | "refund" | "commission"
  amount: number
  note: string | null
  created_at: string
}

export type Escrow = {
  deposited: number
  released_to_seller: number
  refunded_to_buyer: number
  commission: number
  held: number
  entries: EscrowEntry[]
}

export type ContactCard = {
  name: string | null
  contact_name: string | null
  email: string | null
  phone: string | null
  address: string | null
}

export type ServiceType = "logistics" | "credit" | "insurance"
export type ServiceStatus = "requested" | "in_review" | "offered" | "active" | "rejected" | "cancelled"

export type ServiceRequest = {
  id: string
  contract_id: string
  type: ServiceType
  status: ServiceStatus
  requested_by_type: "customer" | "seller" | "admin"
  notes: string | null
  provider: string | null
  operator_note: string | null
  created_at: string
}

export type Moderation = {
  redacted: boolean
  kinds: string[]
  recent_violations: number
  alert: boolean
  message?: string
}

export type TermsSection = { id: string; title: string; body: string }
export type Terms = { version: string; accepted: boolean; accepted_at: string | null; sections: TermsSection[] }

export const REPUTATION_COLOR: Record<ReputationLevel, "grey" | "orange" | "blue" | "green"> = {
  new: "grey",
  bronze: "orange",
  silver: "blue",
  gold: "green",
}

export const SERVICE_STATUS_COLOR: Record<ServiceStatus, "grey" | "orange" | "blue" | "green" | "red"> = {
  requested: "orange",
  in_review: "blue",
  offered: "blue",
  active: "green",
  rejected: "red",
  cancelled: "grey",
}

export const pct = (v: number | null | undefined) => (v == null ? "-" : `${Math.round(v * 100)}%`)

/** Avisa al usuario cuando el servidor ocultó datos de contacto de lo que envió. */
export const notifyModeration = (res: unknown) => {
  const m = (res as { moderation?: Moderation } | undefined)?.moderation
  if (m?.redacted && m.message) toast.warning(m.message, { duration: 8000 })
}

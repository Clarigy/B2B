import type { Reputation } from "./trust"

export type RequestStatus = "open" | "awarded" | "closed" | "cancelled"
export type ProposalStatus = "pending" | "accepted" | "rejected" | "withdrawn"

export type RequestProposal = {
  id: string
  seller_id: string
  product_id: string
  quantity: number
  price_per_unit: number
  advance_percentage: number
  harvest_window_start: string
  harvest_window_end: string
  notes: string | null
  status: ProposalStatus
  forward_contract_id: string | null
  created_at: string
  total_amount: number
  seller?: { id: string; name: string }
  seller_reputation?: Reputation
}

export type PurchaseRequest = {
  id: string
  title: string
  description: string | null
  status: RequestStatus
  quantity: number
  remaining_quantity: number
  proposal_count: number
  unit: string
  min_quality: string | null
  target_price_per_unit: number | null
  currency_code: string
  delivery_window_start: string
  delivery_window_end: string
  delivery_location: string
  expires_at: string | null
  created_at: string
  customer?: { id: string; alias?: string; reputation?: Reputation; email?: string; employee?: { company?: { name: string } } }
  product?: { id: string; title: string } | null
  proposals: RequestProposal[]
}

type BadgeColor = "green" | "red" | "blue" | "orange" | "grey" | "purple"

export const REQUEST_STATUS_COLOR: Record<RequestStatus, BadgeColor> = {
  open: "green",
  awarded: "blue",
  closed: "grey",
  cancelled: "red",
}

export const PROPOSAL_STATUS_COLOR: Record<ProposalStatus, BadgeColor> = {
  pending: "orange",
  accepted: "green",
  rejected: "red",
  withdrawn: "grey",
}

export const requestBuyerName = (r: PurchaseRequest) =>
  r.customer?.alias ?? r.customer?.employee?.company?.name ?? r.customer?.email ?? "-"

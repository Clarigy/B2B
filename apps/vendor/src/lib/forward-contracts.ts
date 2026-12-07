import type { ContactCard, ContractCommission, Escrow, Reputation, ServiceRequest } from "./trust"

export type ContractStatus =
  | "proposed"
  | "accepted"
  | "advance_paid"
  | "in_progress"
  | "delivered"
  | "settled"
  | "cancelled"
  | "defaulted"

export type ContractEvent = {
  id: string
  from_status: ContractStatus | null
  to_status: ContractStatus
  note: string | null
  actor: string | null
  data: Record<string, number> | null
  created_at: string
}

export type ForwardContract = {
  id: string
  status: ContractStatus
  quantity: number
  unit: string
  price_per_unit: number
  currency_code: string
  harvest_window_start: string
  harvest_window_end: string
  advance_percentage: number
  created_at: string
  min_quality?: string | null
  delivery_location?: string
  delivered_quantity?: number | null
  quality_adjustment_pct?: number | null
  final_amount?: number | null
  total_amount: number
  advance_amount: number
  balance_due: number | null
  allowed_transitions: ContractStatus[]
  seller?: { id: string; name: string }
  // Antes del anticipo en garantía el comprador llega solo con un alias.
  customer?: { id: string; alias?: string; email?: string; employee?: { company?: { name: string } } }
  contact_revealed?: boolean
  commission_rate?: number | null
  commission?: ContractCommission
  escrow?: Escrow
  services?: ServiceRequest[]
  counterparty_reputation?: Reputation
  counterparty_contact?: ContactCard | null
  product?: { id: string; title: string }
  events?: ContractEvent[]
}

type BadgeColor = "green" | "red" | "blue" | "orange" | "grey" | "purple"

export const STATUS_COLOR: Record<ContractStatus, BadgeColor> = {
  proposed: "grey",
  accepted: "blue",
  advance_paid: "purple",
  in_progress: "orange",
  delivered: "blue",
  settled: "green",
  cancelled: "red",
  defaulted: "red",
}

const toLocale = (lng: string) => (lng.startsWith("es") ? "es-CO" : "en-US")

export const formatMoney = (amount: number | null | undefined, lng: string, currency = "cop") =>
  amount == null
    ? "-"
    : new Intl.NumberFormat(toLocale(lng), {
        style: "currency",
        currency: currency.toUpperCase(),
        maximumFractionDigits: 0,
      }).format(Number(amount))

export const formatNumber = (n: number | null | undefined, lng: string) =>
  n == null ? "-" : new Intl.NumberFormat(toLocale(lng)).format(Number(n))

export const formatDate = (d: string | null | undefined, lng: string) =>
  d ? new Intl.DateTimeFormat(toLocale(lng), { dateStyle: "medium", timeZone: "UTC" }).format(new Date(d)) : "-"

export const formatDateTime = (d: string, lng: string) =>
  new Intl.DateTimeFormat(toLocale(lng), { dateStyle: "medium", timeStyle: "short" }).format(new Date(d))

export const buyerName = (c: ForwardContract) =>
  c.customer?.alias ?? c.customer?.employee?.company?.name ?? c.customer?.email ?? "-"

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
  customer?: { id: string; email: string; employee?: { company?: { name: string } } }
  product?: { id: string; title: string }
  events?: ContractEvent[]
}

type BadgeColor = "green" | "red" | "blue" | "orange" | "grey" | "purple"

export const STATUS: Record<ContractStatus, { label: string; color: BadgeColor }> = {
  proposed: { label: "Propuesto", color: "grey" },
  accepted: { label: "Aceptado", color: "blue" },
  advance_paid: { label: "Anticipo pagado", color: "purple" },
  in_progress: { label: "En cosecha", color: "orange" },
  delivered: { label: "Entregado", color: "blue" },
  settled: { label: "Liquidado", color: "green" },
  cancelled: { label: "Cancelado", color: "red" },
  defaulted: { label: "Incumplido", color: "red" },
}

export const TRANSITION_LABEL: Record<ContractStatus, string> = {
  proposed: "Volver a propuesto",
  accepted: "Marcar como aceptado",
  advance_paid: "Confirmar anticipo",
  in_progress: "Iniciar cosecha",
  delivered: "Registrar entrega",
  settled: "Liquidar",
  cancelled: "Cancelar contrato",
  defaulted: "Declarar incumplimiento",
}

export const formatMoney = (amount: number | null | undefined, currency = "cop") =>
  amount == null
    ? "-"
    : new Intl.NumberFormat("es-CO", {
        style: "currency",
        currency: currency.toUpperCase(),
        maximumFractionDigits: 0,
      }).format(Number(amount))

export const formatNumber = (n: number | null | undefined) =>
  n == null ? "-" : new Intl.NumberFormat("es-CO").format(Number(n))

export const formatDate = (d: string | null | undefined) =>
  d ? new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(d)) : "-"

export const formatDateTime = (d: string) =>
  new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(d))

export const buyerName = (c: ForwardContract) =>
  c.customer?.employee?.company?.name ?? c.customer?.email ?? "-"

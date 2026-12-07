import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

/*
  Reputación construida solo con contratos hechos dentro de la plataforma.
  Es un activo que se pierde al salirse: nada de lo que se negocie por fuera suma.
*/

export type Reputation = {
  level: "new" | "bronze" | "silver" | "gold"
  settled: number
  defaulted: number
  active: number
  completion_rate: number | null
  on_time_rate: number | null
  avg_quality_adjustment: number | null
  volume: number
}

// Días de gracia después de la ventana de cosecha para contar la entrega como a tiempo.
const ON_TIME_GRACE_DAYS = 7
const ACTIVE = ["accepted", "advance_paid", "in_progress", "delivered"]

const levelFor = (settled: number, completion: number | null): Reputation["level"] => {
  const rate = completion ?? 0
  if (settled >= 15 && rate >= 0.95) return "gold"
  if (settled >= 5 && rate >= 0.9) return "silver"
  if (settled >= 1) return "bronze"
  return "new"
}

const summarize = (contracts: any[], side: "seller" | "customer"): Reputation => {
  const settled = contracts.filter((c) => c.status === "settled")
  const defaulted = contracts.filter((c) => c.status === "defaulted").length
  const active = contracts.filter((c) => ACTIVE.includes(c.status)).length
  const closed = settled.length + defaulted
  const completion = closed ? settled.length / closed : null

  // A tiempo: la entrega quedó registrada antes del fin de la ventana más la gracia (aplica al cultivador).
  const delivered = contracts.filter((c) => ["delivered", "settled"].includes(c.status))
  const onTime = delivered.filter((c) => {
    const ev = (c.events ?? []).find((e: any) => e.to_status === "delivered" && e.from_status !== "delivered")
    if (!ev) return false
    const limit = new Date(c.harvest_window_end).getTime() + ON_TIME_GRACE_DAYS * 86400000
    return new Date(ev.created_at).getTime() <= limit
  }).length
  const quality = settled.map((c) => c.quality_adjustment_pct).filter((q: any) => q != null).map(Number)

  return {
    level: levelFor(settled.length, completion),
    settled: settled.length,
    defaulted,
    active,
    completion_rate: completion,
    on_time_rate: side === "seller" && delivered.length ? onTime / delivered.length : null,
    avg_quality_adjustment: side === "seller" && quality.length ? quality.reduce((a, b) => a + b, 0) / quality.length : null,
    volume: settled.reduce((s, c) => s + Number(c.final_amount ?? 0), 0),
  }
}

export const loadReputations = async (
  scope: any,
  side: "seller" | "customer",
  ids: string[]
): Promise<Record<string, Reputation>> => {
  const unique = [...new Set(ids.filter(Boolean))]
  if (!unique.length) return {}
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const key = side === "seller" ? "seller_id" : "customer_id"
  const { data } = await query.graph({
    entity: "forward_contract",
    fields: [
      "id", "status", "seller_id", "customer_id", "harvest_window_end", "quality_adjustment_pct", "final_amount",
      "events.to_status", "events.from_status", "events.created_at",
    ],
    filters: { [key]: unique },
  })
  const out: Record<string, Reputation> = {}
  for (const id of unique) out[id] = summarize(data.filter((c: any) => c[key] === id), side)
  return out
}

export const loadReputation = async (scope: any, side: "seller" | "customer", id: string) =>
  (await loadReputations(scope, side, [id]))[id]

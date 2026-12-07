import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { ALERT_THRESHOLD, ALERT_WINDOW_DAYS } from "../../../modules/trust/service"
import { buyerAlias, trust } from "../../utils/trust"

// Intentos de compartir datos de contacto, agrupados por cuenta, con alerta si se repiten.
export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const [violations] = await trust(req.scope).listAndCountContactViolations({}, {
    order: { created_at: "DESC" }, take: 500,
  })
  const since = Date.now() - ALERT_WINDOW_DAYS * 86400000
  const byActor = new Map<string, any>()
  for (const v of violations) {
    const key = `${v.actor_type}:${v.actor_id}`
    const a = byActor.get(key) ?? {
      actor_type: v.actor_type, actor_id: v.actor_id, total: 0, recent: 0, last_at: v.created_at, kinds: new Set<string>(),
    }
    a.total++
    if (new Date(v.created_at).getTime() >= since) a.recent++
    ;(v.kinds as unknown as string[]).forEach((k) => a.kinds.add(k))
    byActor.set(key, a)
  }

  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const actors = [...byActor.values()]
  const sellerIds = actors.filter((a) => a.actor_type === "seller").map((a) => a.actor_id)
  const customerIds = actors.filter((a) => a.actor_type === "customer").map((a) => a.actor_id)
  const sellers = sellerIds.length
    ? (await query.graph({ entity: "seller", fields: ["id", "name"], filters: { id: sellerIds } })).data
    : []
  const customers = customerIds.length
    ? (await query.graph({
        entity: "customer", fields: ["id", "email", "employee.company.name"], filters: { id: customerIds },
      })).data
    : []
  const nameOf = (a: any) =>
    a.actor_type === "seller"
      ? sellers.find((s: any) => s.id === a.actor_id)?.name
      : (() => {
          const c: any = customers.find((x: any) => x.id === a.actor_id)
          return c?.employee?.company?.name ?? c?.email ?? buyerAlias(a.actor_id)
        })()

  res.json({
    alert_threshold: ALERT_THRESHOLD,
    alert_window_days: ALERT_WINDOW_DAYS,
    actors: actors
      .map((a) => ({ ...a, name: nameOf(a) ?? a.actor_id, kinds: [...a.kinds], alert: a.recent >= ALERT_THRESHOLD }))
      .sort((x, y) => Number(y.alert) - Number(x.alert) || y.recent - x.recent),
    violations,
  })
}

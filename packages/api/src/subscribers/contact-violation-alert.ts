import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { CONTACT_ALERT_EVENT } from "../api/utils/trust"

type Payload = { actor_type: "customer" | "seller"; actor_id: string; recent_violations: number }

// Alerta al operador cuando una cuenta insiste en compartir datos de contacto.
// Hoy queda en el registro y en el panel admin (Alertas de contacto); aquí se puede
// conectar un correo o Slack al equipo de operaciones.
export default async function contactViolationAlert({ event, container }: SubscriberArgs<Payload>) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const { actor_type, actor_id, recent_violations } = event.data
  logger.warn(
    `[confianza] ${actor_type === "seller" ? "Vendedor" : "Comprador"} ${actor_id} lleva ` +
      `${recent_violations} intentos recientes de compartir datos de contacto`
  )
}

export const config: SubscriberConfig = { event: CONTACT_ALERT_EVENT }

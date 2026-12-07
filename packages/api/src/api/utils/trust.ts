import { createHash } from "crypto"
import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { TRUST_MODULE } from "../../modules/trust"
import type TrustModuleService from "../../modules/trust/service"
import type { ActorType, Moderation, ScreenContext } from "../../modules/trust/service"

export const trust = (scope: any): TrustModuleService => scope.resolve(TRUST_MODULE)

export const CONTACT_ALERT_EVENT = "trust.contact_violation.alert"

/**
 * Filtra datos de contacto de varios campos de texto de un cuerpo.
 * Registra un solo intento por cuerpo y avisa al operador si ya son repetidos.
 */
export const screenFields = async <T extends Record<string, any>>(
  scope: any,
  body: T,
  fields: (keyof T)[],
  ctx: ScreenContext
): Promise<{ body: T; moderation: Moderation }> => {
  const present = fields.filter((f) => typeof body[f] === "string" && body[f])
  const { texts, moderation } = await trust(scope).screenMany(
    present.map((f) => body[f] as string),
    ctx
  )
  const out: T = { ...body }
  present.forEach((f, i) => ((out as any)[f] = texts[i]))
  if (moderation.alert) {
    const eventBus = scope.resolve(Modules.EVENT_BUS)
    await eventBus.emit({
      name: CONTACT_ALERT_EVENT,
      data: { actor_type: ctx.actor_type, actor_id: ctx.actor_id, recent_violations: moderation.recent_violations },
    })
  }
  return { body: out, moderation }
}

export const moderationNotice = (m: Moderation) =>
  m.redacted
    ? {
        ...m,
        message:
          "Ocultamos datos de contacto del mensaje. Los datos de la contraparte se comparten cuando el contrato " +
          "está aceptado y con el anticipo en garantía." +
          (m.alert ? " Tu cuenta tiene varios intentos recientes y quedó en revisión." : ""),
      }
    : m

/** Exige que la cuenta haya aceptado la versión vigente de los términos de uso. */
export const assertTermsAccepted = async (scope: any, actor_type: ActorType, actor_id: string) => {
  const status = await trust(scope).termsStatus(actor_type, actor_id)
  if (!status.accepted) {
    throw new MedusaError(
      MedusaError.Types.NOT_ALLOWED,
      "Debes aceptar los términos de uso vigentes (incluida la cláusula de no elusión) antes de negociar."
    )
  }
}

// ---------- Identidad protegida ----------

const shortHash = (id: string) => createHash("sha256").update(id).digest("hex").slice(0, 4).toUpperCase()

/** Nombre estable que identifica al comprador sin revelar quién es. */
export const buyerAlias = (customerId: string) => `Comprador #${shortHash(customerId)}`

/** Quita del cliente todo lo que permite contactarlo o identificarlo. */
export const maskCustomer = (customer: any) =>
  customer?.id ? { id: customer.id, alias: buyerAlias(customer.id) } : customer

// ---------- Datos de contacto de la contraparte ----------

export const loadBuyerContact = async (scope: any, customerId: string) => {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [c] } = await query.graph({
    entity: "customer",
    fields: [
      "id", "email", "first_name", "last_name", "phone", "company_name",
      "employee.company.name", "employee.company.email", "employee.company.phone",
      "employee.company.address", "employee.company.city", "employee.company.state",
    ],
    filters: { id: customerId },
  })
  if (!c) return null
  const company = c.employee?.company
  return {
    name: company?.name ?? c.company_name ?? null,
    contact_name: [c.first_name, c.last_name].filter(Boolean).join(" ") || null,
    email: c.email ?? company?.email ?? null,
    phone: c.phone ?? company?.phone ?? null,
    address: [company?.address, company?.city, company?.state].filter(Boolean).join(", ") || null,
  }
}

export const loadSellerContact = async (scope: any, sellerId: string) => {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [s] } = await query.graph({
    entity: "seller",
    fields: ["id", "name", "email", "phone", "address.*"],
    filters: { id: sellerId },
  })
  if (!s) return null
  const a = s.address ?? {}
  return {
    name: s.name,
    contact_name: null,
    email: s.email ?? null,
    phone: s.phone ?? null,
    address: [a.address_1, a.address_2, a.city, a.province].filter(Boolean).join(", ") || null,
  }
}

import { MedusaService } from "@medusajs/framework/utils"
import ContactViolation from "./models/contact-violation"
import TermsAcceptance from "./models/terms-acceptance"
import ServiceRequest from "./models/service-request"
import { screenContactData, type ContactKind } from "./contact-guard"
import { TERMS_VERSION } from "./terms"

// Intentos en la ventana que disparan una alerta al operador.
export const ALERT_THRESHOLD = 3
export const ALERT_WINDOW_DAYS = 30

export type ActorType = "customer" | "seller"

export type ScreenContext = {
  actor_type: ActorType
  actor_id: string
  author_id?: string | null
  seller_id?: string | null
  customer_id?: string | null
  context: string
  context_id?: string | null
}

export type Moderation = {
  redacted: boolean
  kinds: ContactKind[]
  recent_violations: number
  alert: boolean
}

class TrustModuleService extends MedusaService({ ContactViolation, TermsAcceptance, ServiceRequest }) {
  /** Oculta datos de contacto y, si había, registra el intento y dice si ya amerita alerta. */
  async screen(text: string, ctx: ScreenContext): Promise<{ text: string; moderation: Moderation }> {
    const { texts, moderation } = await this.screenMany([text], ctx)
    return { text: texts[0], moderation }
  }

  /** Igual que screen, para varios campos de un mismo envío: un solo intento registrado. */
  async screenMany(texts: string[], ctx: ScreenContext): Promise<{ texts: string[]; moderation: Moderation }> {
    const results = texts.map((t) => screenContactData(t))
    const hit = results.filter((r) => r.redacted)
    if (!hit.length) {
      return { texts, moderation: { redacted: false, kinds: [], recent_violations: 0, alert: false } }
    }
    const r = {
      kinds: [...new Set(hit.flatMap((x) => x.kinds))],
      text: hit.map((x) => x.text).join("\n"),
    }
    const original = texts.filter((_, i) => results[i].redacted).join("\n")
    await this.createContactViolations({
      actor_type: ctx.actor_type,
      actor_id: ctx.actor_id,
      author_id: ctx.author_id ?? null,
      seller_id: ctx.seller_id ?? null,
      customer_id: ctx.customer_id ?? null,
      context: ctx.context,
      context_id: ctx.context_id ?? null,
      kinds: r.kinds as any,
      original_text: original,
      redacted_text: r.text,
    })
    const recent = await this.countRecentViolations(ctx.actor_type, ctx.actor_id)
    return {
      texts: results.map((x) => x.text),
      moderation: { redacted: true, kinds: r.kinds, recent_violations: recent, alert: recent >= ALERT_THRESHOLD },
    }
  }

  async countRecentViolations(actor_type: ActorType, actor_id: string) {
    const since = new Date(Date.now() - ALERT_WINDOW_DAYS * 24 * 3600 * 1000)
    const [, count] = await this.listAndCountContactViolations({
      actor_type,
      actor_id,
      created_at: { $gte: since },
    } as any)
    return count
  }

  async termsStatus(actor_type: ActorType, actor_id: string) {
    const [accepted] = await this.listTermsAcceptances(
      { actor_type, actor_id, version: TERMS_VERSION },
      { take: 1, order: { created_at: "DESC" } }
    )
    return { version: TERMS_VERSION, accepted: !!accepted, accepted_at: accepted?.created_at ?? null }
  }

  async acceptTerms(actor_type: ActorType, actor_id: string, accepted_by: string | null, ip: string | null) {
    const status = await this.termsStatus(actor_type, actor_id)
    if (status.accepted) return status
    await this.createTermsAcceptances({ actor_type, actor_id, accepted_by, version: TERMS_VERSION, ip })
    return this.termsStatus(actor_type, actor_id)
  }
}

export default TrustModuleService

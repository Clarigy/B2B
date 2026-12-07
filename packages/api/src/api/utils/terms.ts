import { TERMS_SECTIONS } from "../../modules/trust/terms"
import type { ActorType } from "../../modules/trust/service"
import { trust } from "./trust"

export const termsPayload = async (scope: any, actor_type: ActorType, actor_id: string) => ({
  terms: {
    ...(await trust(scope).termsStatus(actor_type, actor_id)),
    sections: TERMS_SECTIONS,
  },
})

export const acceptTerms = async (
  scope: any, actor_type: ActorType, actor_id: string, accepted_by: string | null, ip: string | null
) => {
  await trust(scope).acceptTerms(actor_type, actor_id, accepted_by, ip)
  return termsPayload(scope, actor_type, actor_id)
}

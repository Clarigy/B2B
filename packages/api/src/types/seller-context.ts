import type { AuthenticatedMedusaRequest } from "@medusajs/framework/http"

export type VendorRequest<TBody = unknown> = AuthenticatedMedusaRequest<TBody> & {
  seller_context?: { seller_id: string; currency_code: string }
}

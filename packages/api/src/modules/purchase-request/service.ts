import { MedusaError, MedusaService } from "@medusajs/framework/utils"
import PurchaseRequest from "./models/purchase-request"
import RequestProposal from "./models/request-proposal"

class PurchaseRequestModuleService extends MedusaService({
  PurchaseRequest,
  RequestProposal,
}) {
  /** Cantidad aún sin cubrir: pedida menos lo ya aceptado. */
  static remaining(request: { quantity: number; proposals?: { status: string; quantity: number }[] }) {
    const accepted = (request.proposals ?? [])
      .filter((p) => p.status === "accepted")
      .reduce((s, p) => s + Number(p.quantity), 0)
    return Math.max(0, Number(request.quantity) - accepted)
  }

  async assertOpen(requestId: string) {
    const request = await this.retrievePurchaseRequest(requestId, { relations: ["proposals"] })
    if (request.status !== "open") {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "La necesidad ya no recibe propuestas")
    }
    if (request.expires_at && new Date(request.expires_at) < new Date()) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "La necesidad está vencida")
    }
    return request
  }
}

export default PurchaseRequestModuleService

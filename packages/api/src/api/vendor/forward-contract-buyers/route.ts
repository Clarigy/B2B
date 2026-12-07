import type { VendorRequest } from "../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { FORWARD_CONTRACT_MODULE } from "../../../modules/forward-contract"
import type ForwardContractModuleService from "../../../modules/forward-contract/service"
import { buyerAlias } from "../../utils/trust"
import { loadReputations } from "../../utils/reputation"

// Compradores registrados (módulo company), con alias en lugar de nombre y correo:
// la identidad se revela cuando un contrato queda pagado. Incluye su reputación y la
// comisión que tendría un contrato nuevo con este vendedor.
export const GET = async (req: VendorRequest, res: MedusaResponse) => {
  const sellerId = req.seller_context!.seller_id
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const contracts: ForwardContractModuleService = req.scope.resolve(FORWARD_CONTRACT_MODULE)
  const { data } = await query.graph({ entity: "employee", fields: ["id", "customer.id"] })
  const ids = [...new Set((data as any[]).map((e) => e.customer?.id).filter(Boolean))] as string[]
  const reputations = await loadReputations(req.scope, "customer", ids)
  const buyers = await Promise.all(
    ids.map(async (id) => ({
      customer_id: id,
      alias: buyerAlias(id),
      reputation: reputations[id],
      commission: await contracts.commissionForPair(sellerId, id),
    }))
  )
  res.json({ buyers })
}

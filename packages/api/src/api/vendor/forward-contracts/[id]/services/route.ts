import type { VendorRequest } from "../../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { requestService, type CreateServiceRequestType } from "../../../../utils/service-requests"

// El cultivador pide transporte, crédito sobre la cosecha o seguro para este contrato.
export const POST = async (req: VendorRequest<CreateServiceRequestType>, res: MedusaResponse) => {
  const sellerId = req.seller_context!.seller_id
  const service = await requestService(
    req.scope, req.params.id, { seller_id: sellerId }, { type: "seller", id: sellerId }, req.validatedBody
  )
  res.status(201).json({ service_request: service })
}

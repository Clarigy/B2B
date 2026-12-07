import { defineLink } from "@medusajs/framework/utils"
import SellerModule from "@mercurjs/core/modules/seller"
import PurchaseRequestModule from "../modules/purchase-request"

// Un cultivador (vendedor) envía muchas propuestas.
export default defineLink(
  { linkable: PurchaseRequestModule.linkable.requestProposal, isList: true },
  SellerModule.linkable.seller
)

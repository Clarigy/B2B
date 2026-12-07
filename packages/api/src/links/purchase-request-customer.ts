import { defineLink } from "@medusajs/framework/utils"
import CustomerModule from "@medusajs/medusa/customer"
import PurchaseRequestModule from "../modules/purchase-request"

// Un comprador publica muchas necesidades.
export default defineLink(
  { linkable: PurchaseRequestModule.linkable.purchaseRequest, isList: true },
  CustomerModule.linkable.customer
)

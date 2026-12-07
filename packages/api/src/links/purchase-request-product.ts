import { defineLink } from "@medusajs/framework/utils"
import ProductModule from "@medusajs/medusa/product"
import PurchaseRequestModule from "../modules/purchase-request"

// Producto del catálogo al que se refiere la necesidad (opcional).
export default defineLink(
  { linkable: PurchaseRequestModule.linkable.purchaseRequest, isList: true },
  ProductModule.linkable.product
)

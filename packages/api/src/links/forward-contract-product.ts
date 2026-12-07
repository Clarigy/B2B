import { defineLink } from "@medusajs/framework/utils"
import ProductModule from "@medusajs/medusa/product"
import ForwardContractModule from "../modules/forward-contract"

// Un producto del catálogo puede estar en muchos contratos.
export default defineLink(
  { linkable: ForwardContractModule.linkable.forwardContract, isList: true },
  ProductModule.linkable.product
)

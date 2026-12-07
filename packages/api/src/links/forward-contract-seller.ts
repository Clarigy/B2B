import { defineLink } from "@medusajs/framework/utils"
import ForwardContractModule from "../modules/forward-contract"
import SellerModule from "@mercurjs/core/modules/seller"

// Un vendedor (productor o cooperativa) tiene muchos contratos.
export default defineLink(
  { linkable: ForwardContractModule.linkable.forwardContract, isList: true },
  SellerModule.linkable.seller
)

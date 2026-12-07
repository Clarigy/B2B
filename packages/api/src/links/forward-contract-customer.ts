import { defineLink } from "@medusajs/framework/utils"
import CustomerModule from "@medusajs/medusa/customer"
import ForwardContractModule from "../modules/forward-contract"

// Un comprador tiene muchos contratos.
export default defineLink(
  { linkable: ForwardContractModule.linkable.forwardContract, isList: true },
  CustomerModule.linkable.customer
)

import { Module } from "@medusajs/framework/utils"
import ForwardContractModuleService from "./service"

export const FORWARD_CONTRACT_MODULE = "forward_contract"

export default Module(FORWARD_CONTRACT_MODULE, {
  service: ForwardContractModuleService,
})

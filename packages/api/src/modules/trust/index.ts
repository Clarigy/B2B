import { Module } from "@medusajs/framework/utils"
import TrustModuleService from "./service"

export const TRUST_MODULE = "trust"

export default Module(TRUST_MODULE, {
  service: TrustModuleService,
})

import { Module } from "@medusajs/framework/utils"
import PurchaseRequestModuleService from "./service"

export const PURCHASE_REQUEST_MODULE = "purchase_request"

export default Module(PURCHASE_REQUEST_MODULE, {
  service: PurchaseRequestModuleService,
})

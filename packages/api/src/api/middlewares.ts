import { defineMiddlewares } from "@medusajs/medusa"
import { validateAndTransformBody } from "@medusajs/framework"
import {
  AdminCreateForwardContract,
  AdminTransitionForwardContract,
} from "./admin/forward-contracts/validators"
import {
  ForwardContractNote,
  VendorCreateForwardContract,
  VendorTransitionForwardContract,
} from "./vendor/forward-contracts/validators"

export default defineMiddlewares({
  routes: [
    {
      matcher: "/vendor/forward-contracts",
      method: ["POST"],
      middlewares: [validateAndTransformBody(VendorCreateForwardContract)],
    },
    {
      matcher: "/vendor/forward-contracts/:id/transition",
      method: ["POST"],
      middlewares: [validateAndTransformBody(VendorTransitionForwardContract)],
    },
    {
      matcher: "/vendor/forward-contracts/:id/notes",
      method: ["POST"],
      middlewares: [validateAndTransformBody(ForwardContractNote)],
    },
    {
      matcher: "/admin/forward-contracts",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminCreateForwardContract)],
    },
    {
      matcher: "/admin/forward-contracts/:id/transition",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminTransitionForwardContract)],
    },
    {
      matcher: "/admin/forward-contracts/:id/notes",
      method: ["POST"],
      middlewares: [validateAndTransformBody(ForwardContractNote)],
    },
  ],
})

import { defineMiddlewares } from "@medusajs/medusa"
import { authenticate, validateAndTransformBody } from "@medusajs/framework"
import { StoreCreatePurchaseRequest } from "./store/purchase-requests/validators"
import { VendorCreateProposal } from "./vendor/purchase-requests/validators"
import { QuoteMessageBody, StoreRequestQuote } from "./store/quotes/validators"
import { VendorUpdateQuoteItem } from "./vendor/quotes/validators"
import {
  AdminCreateForwardContract,
  AdminTransitionForwardContract,
} from "./admin/forward-contracts/validators"
import {
  ForwardContractNote,
  VendorCreateForwardContract,
  VendorTransitionForwardContract,
} from "./vendor/forward-contracts/validators"
import { AdminUpdateServiceRequest, CreateServiceRequest } from "./utils/service-requests"
import { StoreTransitionForwardContract } from "./store/forward-contracts/validators"

export default defineMiddlewares({
  routes: [
    // Contratos y términos de uso del comprador: debe haber iniciado sesión.
    {
      matcher: "/store/forward-contracts*",
      method: "ALL",
      middlewares: [authenticate("customer", ["session", "bearer"])],
    },
    {
      matcher: "/store/terms*",
      method: "ALL",
      middlewares: [authenticate("customer", ["session", "bearer"])],
    },
    {
      matcher: "/store/forward-contracts/:id/transition",
      method: ["POST"],
      middlewares: [validateAndTransformBody(StoreTransitionForwardContract)],
    },
    {
      matcher: "/store/forward-contracts/:id/services",
      method: ["POST"],
      middlewares: [validateAndTransformBody(CreateServiceRequest)],
    },
    {
      matcher: "/vendor/forward-contracts/:id/services",
      method: ["POST"],
      middlewares: [validateAndTransformBody(CreateServiceRequest)],
    },
    {
      matcher: "/admin/service-requests/:id",
      method: ["POST"],
      middlewares: [validateAndTransformBody(AdminUpdateServiceRequest)],
    },
    // Cotizaciones: el comprador debe haber iniciado sesión.
    {
      matcher: "/store/quotes*",
      method: "ALL",
      middlewares: [authenticate("customer", ["session", "bearer"])],
    },
    { matcher: "/store/quotes", method: ["POST"], middlewares: [validateAndTransformBody(StoreRequestQuote)] },
    { matcher: "/store/quotes/:id/messages", method: ["POST"], middlewares: [validateAndTransformBody(QuoteMessageBody)] },
    { matcher: "/vendor/quotes/:id/messages", method: ["POST"], middlewares: [validateAndTransformBody(QuoteMessageBody)] },
    { matcher: "/vendor/quotes/:id/items/:item_id", method: ["POST"], middlewares: [validateAndTransformBody(VendorUpdateQuoteItem)] },
    // Tablero de necesidades: el comprador debe haber iniciado sesión.
    {
      matcher: "/store/purchase-requests*",
      method: "ALL",
      middlewares: [authenticate("customer", ["session", "bearer"])],
    },
    {
      matcher: "/store/purchase-requests",
      method: ["POST"],
      middlewares: [validateAndTransformBody(StoreCreatePurchaseRequest)],
    },
    {
      matcher: "/vendor/purchase-requests/:id/proposals",
      method: ["POST"],
      middlewares: [validateAndTransformBody(VendorCreateProposal)],
    },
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

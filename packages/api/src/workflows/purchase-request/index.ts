import {
  createStep,
  createWorkflow,
  StepResponse,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { createRemoteLinkStep } from "@medusajs/medusa/core-flows"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { PURCHASE_REQUEST_MODULE } from "../../modules/purchase-request"
import PurchaseRequestModuleService from "../../modules/purchase-request/service"
import { FORWARD_CONTRACT_MODULE } from "../../modules/forward-contract"
import type ForwardContractModuleService from "../../modules/forward-contract/service"
import { createForwardContractWorkflow } from "../forward-contract"

const svcOf = (container: any): PurchaseRequestModuleService => container.resolve(PURCHASE_REQUEST_MODULE)

// ---------- Publicar una necesidad (comprador) ----------

export type CreatePurchaseRequestInput = {
  customer_id: string
  product_id?: string | null
  title: string
  description?: string | null
  quantity: number
  unit?: string
  min_quality?: string | null
  target_price_per_unit?: number | null
  currency_code?: string
  delivery_window_start: string
  delivery_window_end: string
  delivery_location: string
  expires_at?: string | null
}

const createRequestStep = createStep(
  "create-purchase-request",
  async (input: CreatePurchaseRequestInput, { container }) => {
    if (new Date(input.delivery_window_end) < new Date(input.delivery_window_start)) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "La fecha final de entrega es anterior a la inicial")
    }
    const request = await svcOf(container).createPurchaseRequests(input as any)
    return new StepResponse(request, request.id)
  },
  async (id, { container }) => {
    if (id) await svcOf(container).deletePurchaseRequests(id)
  }
)

export const createPurchaseRequestWorkflow = createWorkflow(
  "create-purchase-request",
  (input: CreatePurchaseRequestInput) => {
    const request = createRequestStep(input)
    const links = transform({ request, input }, ({ request, input }) => {
      const l: any[] = [
        { [PURCHASE_REQUEST_MODULE]: { purchase_request_id: request.id }, [Modules.CUSTOMER]: { customer_id: input.customer_id } },
      ]
      if (input.product_id) {
        l.push({ [PURCHASE_REQUEST_MODULE]: { purchase_request_id: request.id }, [Modules.PRODUCT]: { product_id: input.product_id } })
      }
      return l
    })
    createRemoteLinkStep(links)
    return new WorkflowResponse(request)
  }
)

// ---------- Cerrar / cancelar una necesidad (comprador) ----------

const setRequestStatusStep = createStep(
  "set-purchase-request-status",
  async (input: { id: string; customer_id?: string; status: "closed" | "cancelled" }, { container }) => {
    const svc = svcOf(container)
    const request = await svc.retrievePurchaseRequest(input.id, { relations: ["proposals"] })
    if (input.customer_id && request.customer_id !== input.customer_id) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Necesidad no encontrada")
    }
    if (request.status !== "open") {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "La necesidad ya no está abierta")
    }
    // Las propuestas que nadie contestó quedan rechazadas.
    const pending = (request.proposals ?? []).filter((p) => p.status === "pending").map((p) => p.id)
    if (pending.length) {
      await svc.updateRequestProposals(pending.map((id) => ({ id, status: "rejected" as const })))
    }
    return new StepResponse(await svc.updatePurchaseRequests({ id: input.id, status: input.status }))
  }
)

export const setPurchaseRequestStatusWorkflow = createWorkflow(
  "set-purchase-request-status",
  (input: { id: string; customer_id?: string; status: "closed" | "cancelled" }) =>
    new WorkflowResponse(setRequestStatusStep(input))
)

// ---------- Enviar una propuesta (cultivador) ----------

export type CreateProposalInput = {
  request_id: string
  seller_id: string
  product_id: string
  quantity: number
  price_per_unit: number
  advance_percentage?: number
  harvest_window_start: string
  harvest_window_end: string
  notes?: string | null
}

const createProposalStep = createStep(
  "create-request-proposal",
  async (input: CreateProposalInput, { container }) => {
    const svc = svcOf(container)
    const request = await svc.assertOpen(input.request_id)
    const remaining = PurchaseRequestModuleService.remaining(request as any)
    if (input.quantity > remaining) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `La cantidad propuesta supera lo que falta por cubrir (${remaining} ${request.unit})`
      )
    }
    const alreadyPending = (request.proposals ?? []).some(
      (p) => p.seller_id === input.seller_id && p.status === "pending"
    )
    if (alreadyPending) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "Ya tienes una propuesta pendiente en esta necesidad")
    }
    const { request_id, ...data } = input
    const proposal = await svc.createRequestProposals({ ...data, request_id } as any)
    return new StepResponse(proposal, proposal.id)
  },
  async (id, { container }) => {
    if (id) await svcOf(container).deleteRequestProposals(id)
  }
)

export const createRequestProposalWorkflow = createWorkflow(
  "create-request-proposal",
  (input: CreateProposalInput) => {
    const proposal = createProposalStep(input)
    createRemoteLinkStep(
      transform({ proposal, input }, ({ proposal, input }) => [
        { [PURCHASE_REQUEST_MODULE]: { request_proposal_id: proposal.id }, seller: { seller_id: input.seller_id } },
      ]) as any
    )
    return new WorkflowResponse(proposal)
  }
)

// ---------- Retirar (cultivador) o rechazar (comprador) una propuesta ----------

const closeProposalStep = createStep(
  "close-request-proposal",
  async (
    input: { proposal_id: string; status: "withdrawn" | "rejected"; seller_id?: string; customer_id?: string },
    { container }
  ) => {
    const svc = svcOf(container)
    const proposal = await svc.retrieveRequestProposal(input.proposal_id, { relations: ["request"] })
    const mine =
      (input.seller_id && proposal.seller_id === input.seller_id) ||
      (input.customer_id && proposal.request.customer_id === input.customer_id)
    if (!mine) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Propuesta no encontrada")
    if (proposal.status !== "pending") {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "La propuesta ya fue respondida")
    }
    return new StepResponse(await svc.updateRequestProposals({ id: proposal.id, status: input.status }))
  }
)

export const closeRequestProposalWorkflow = createWorkflow(
  "close-request-proposal",
  (input: { proposal_id: string; status: "withdrawn" | "rejected"; seller_id?: string; customer_id?: string }) =>
    new WorkflowResponse(closeProposalStep(input))
)

// ---------- Aceptar una propuesta: nace el contrato a futuro (comprador) ----------

export type AcceptProposalInput = { proposal_id: string; customer_id: string }

const validateAcceptStep = createStep(
  "validate-accept-proposal",
  async (input: AcceptProposalInput, { container }) => {
    const svc = svcOf(container)
    const proposal = await svc.retrieveRequestProposal(input.proposal_id, { relations: ["request"] })
    if (proposal.request.customer_id !== input.customer_id) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Propuesta no encontrada")
    }
    if (proposal.status !== "pending") {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "La propuesta ya fue respondida")
    }
    const request = await svc.assertOpen(proposal.request.id)
    if (Number(proposal.quantity) > PurchaseRequestModuleService.remaining(request as any)) {
      throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "La propuesta supera lo que falta por cubrir")
    }
    return new StepResponse({
      proposal_id: proposal.id,
      request_id: request.id,
      contract: {
        seller_id: proposal.seller_id,
        customer_id: request.customer_id,
        product_id: proposal.product_id,
        quantity: Number(proposal.quantity),
        unit: request.unit,
        price_per_unit: Number(proposal.price_per_unit),
        currency_code: request.currency_code,
        min_quality: request.min_quality ?? undefined,
        harvest_window_start: new Date(proposal.harvest_window_start).toISOString(),
        harvest_window_end: new Date(proposal.harvest_window_end).toISOString(),
        delivery_location: request.delivery_location,
        advance_percentage: proposal.advance_percentage,
        actor: input.customer_id,
      },
    })
  }
)

const finalizeAcceptStep = createStep(
  "finalize-accept-proposal",
  async (input: { proposal_id: string; request_id: string; contract_id: string; customer_id: string }, { container }) => {
    const contracts: ForwardContractModuleService = container.resolve(FORWARD_CONTRACT_MODULE)
    await contracts.transition(
      input.contract_id,
      { to: "accepted", actor: input.customer_id, note: "Aceptado desde el tablero de necesidades" },
      "customer"
    )
    const svc = svcOf(container)
    await svc.updateRequestProposals({ id: input.proposal_id, status: "accepted", forward_contract_id: input.contract_id })
    const request = await svc.retrievePurchaseRequest(input.request_id, { relations: ["proposals"] })
    if (PurchaseRequestModuleService.remaining(request as any) <= 0) {
      // Cubierta toda la cantidad: se adjudica y las demás propuestas quedan rechazadas.
      const pending = (request.proposals ?? []).filter((p) => p.status === "pending").map((p) => p.id)
      if (pending.length) await svc.updateRequestProposals(pending.map((id) => ({ id, status: "rejected" as const })))
      await svc.updatePurchaseRequests({ id: request.id, status: "awarded" })
    }
    return new StepResponse({ proposal_id: input.proposal_id, forward_contract_id: input.contract_id })
  }
)

export const acceptRequestProposalWorkflow = createWorkflow(
  "accept-request-proposal",
  (input: AcceptProposalInput) => {
    const validated = validateAcceptStep(input)
    const contract = createForwardContractWorkflow.runAsStep({
      input: transform({ validated }, ({ validated }) => validated.contract),
    })
    const result = finalizeAcceptStep(
      transform({ validated, contract, input }, ({ validated, contract, input }) => ({
        proposal_id: validated.proposal_id,
        request_id: validated.request_id,
        contract_id: contract.id,
        customer_id: input.customer_id,
      }))
    )
    return new WorkflowResponse(result)
  }
)

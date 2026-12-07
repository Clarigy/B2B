import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { createRemoteLinkStep } from "@medusajs/medusa/core-flows"
import { Modules } from "@medusajs/framework/utils"
import { FORWARD_CONTRACT_MODULE } from "../../modules/forward-contract"
import type ForwardContractModuleService from "../../modules/forward-contract/service"
import type { ContractActorType, TransitionInput } from "../../modules/forward-contract/service"

export type CreateForwardContractInput = {
  seller_id: string
  customer_id: string
  product_id: string
  variant_id?: string
  quantity: number
  unit?: string
  price_per_unit: number
  currency_code?: string
  min_quality?: string
  harvest_window_start: string
  harvest_window_end: string
  delivery_location: string
  advance_percentage?: number
  actor?: string
}

const createContractStep = createStep(
  "create-forward-contract",
  async (input: CreateForwardContractInput, { container }) => {
    const svc: ForwardContractModuleService = container.resolve(FORWARD_CONTRACT_MODULE)
    const { actor, ...data } = input
    // La tarifa queda fija desde el inicio: las partes saben qué comisión pagarán.
    const tier = await svc.commissionForPair(input.seller_id, input.customer_id)
    const contract = await svc.createForwardContracts({
      ...data,
      commission_rate: tier.rate,
      commission_tier: tier.tier,
    } as any)
    await svc.createContractEvents({
      contract_id: contract.id,
      from_status: null,
      to_status: "proposed",
      actor: actor ?? null,
    })
    return new StepResponse(contract, contract.id)
  },
  async (id, { container }) => {
    if (!id) return
    const svc: ForwardContractModuleService = container.resolve(FORWARD_CONTRACT_MODULE)
    await svc.deleteForwardContracts(id)
  }
)

export const createForwardContractWorkflow = createWorkflow(
  "create-forward-contract",
  (input: CreateForwardContractInput) => {
    const contract = createContractStep(input)
    createRemoteLinkStep([
      { [FORWARD_CONTRACT_MODULE]: { forward_contract_id: contract.id }, seller: { seller_id: input.seller_id } },
      { [FORWARD_CONTRACT_MODULE]: { forward_contract_id: contract.id }, [Modules.CUSTOMER]: { customer_id: input.customer_id } },
      { [FORWARD_CONTRACT_MODULE]: { forward_contract_id: contract.id }, [Modules.PRODUCT]: { product_id: input.product_id } },
    ] as any)
    return new WorkflowResponse(contract)
  }
)

const transitionStep = createStep(
  "transition-forward-contract",
  async (input: TransitionWorkflowInput, { container }) => {
    const svc: ForwardContractModuleService = container.resolve(FORWARD_CONTRACT_MODULE)
    const { id, actor_type, ...rest } = input
    return new StepResponse(await svc.transition(id, rest, actor_type ?? "admin"))
  }
)

export type TransitionWorkflowInput = { id: string; actor_type?: ContractActorType } & TransitionInput

export const transitionForwardContractWorkflow = createWorkflow(
  "transition-forward-contract",
  (input: TransitionWorkflowInput) => new WorkflowResponse(transitionStep(input))
)

const addNoteStep = createStep(
  "add-forward-contract-note",
  async (input: { id: string; note: string; actor?: string }, { container }) => {
    const svc: ForwardContractModuleService = container.resolve(FORWARD_CONTRACT_MODULE)
    return new StepResponse(await svc.addNote(input.id, input.note, input.actor))
  }
)

export const addForwardContractNoteWorkflow = createWorkflow(
  "add-forward-contract-note",
  (input: { id: string; note: string; actor?: string }) => new WorkflowResponse(addNoteStep(input))
)

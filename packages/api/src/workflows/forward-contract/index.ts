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
import type { TransitionInput } from "../../modules/forward-contract/service"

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
    const contract = await svc.createForwardContracts(data as any)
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
  async (input: { id: string } & TransitionInput, { container }) => {
    const svc: ForwardContractModuleService = container.resolve(FORWARD_CONTRACT_MODULE)
    const { id, ...rest } = input
    return new StepResponse(await svc.transition(id, rest))
  }
)

export const transitionForwardContractWorkflow = createWorkflow(
  "transition-forward-contract",
  (input: { id: string } & TransitionInput) => new WorkflowResponse(transitionStep(input))
)

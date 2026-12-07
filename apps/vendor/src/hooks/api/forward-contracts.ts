import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { queryKeysFactory } from "@mercurjs/dashboard-shared"
import { client } from "../../lib/client"
import type { ContractStatus, ForwardContract } from "../../lib/forward-contracts"
import type { CommissionInfo, Reputation } from "../../lib/trust"
import { notifyModeration } from "../../lib/trust"

export const forwardContractKeys = queryKeysFactory("forward_contracts")

export type CreateForwardContractPayload = {
  currency_code: string
  customer_id: string
  product_id: string
  quantity: number
  unit: string
  price_per_unit: number
  min_quality?: string
  harvest_window_start: string
  harvest_window_end: string
  delivery_location: string
  advance_percentage: number
}

export const useForwardContracts = () =>
  useQuery({
    queryKey: forwardContractKeys.lists(),
    queryFn: async () =>
      (await client.vendor.forwardContracts.query()) as { forward_contracts: ForwardContract[]; count: number },
  })

export const useForwardContract = (id: string) =>
  useQuery({
    queryKey: forwardContractKeys.detail(id),
    queryFn: async () =>
      (await client.vendor.forwardContracts.$id.query({ $id: id })) as { forward_contract: ForwardContract },
  })

export const useForwardContractBuyers = () =>
  useQuery({
    queryKey: ["forward_contract_buyers"],
    queryFn: async () =>
      (await client.vendor.forwardContractBuyers.query()) as {
        buyers: { customer_id: string; alias: string; reputation: Reputation; commission: CommissionInfo }[]
      },
  })

export const useSellerProducts = () =>
  useQuery({
    queryKey: ["forward_contract_products"],
    queryFn: async () =>
      (await client.vendor.products.query({ fields: "id,title", limit: 100 })) as {
        products: { id: string; title: string }[]
      },
  })

const useInvalidate = () => {
  const queryClient = useQueryClient()
  return (id?: string) => {
    queryClient.invalidateQueries({ queryKey: forwardContractKeys.lists() })
    if (id) {
      queryClient.invalidateQueries({ queryKey: forwardContractKeys.detail(id) })
    }
  }
}

export const useCreateForwardContract = () => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (payload: CreateForwardContractPayload) => client.vendor.forwardContracts.mutate(payload),
    onSuccess: (res) => {
      notifyModeration(res)
      invalidate()
    },
  })
}

export const useTransitionForwardContract = (id: string) => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (payload: { to: ContractStatus; note?: string }) =>
      client.vendor.forwardContracts.$id.transition.mutate({
        $id: id,
        ...payload,
        to: payload.to as "cancelled" | "in_progress",
      }),
    onSuccess: () => invalidate(id),
  })
}

export const useAddForwardContractNote = (id: string) => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (note: string) => client.vendor.forwardContracts.$id.notes.mutate({ $id: id, note }),
    onSuccess: (res) => {
      notifyModeration(res)
      invalidate(id)
    },
  })
}

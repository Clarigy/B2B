import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { queryKeysFactory } from "@mercurjs/dashboard-shared"
import { client } from "../../lib/client"
import type { ContractStatus, ForwardContract } from "../../lib/forward-contracts"

export const forwardContractKeys = queryKeysFactory("admin_forward_contracts")

export type AdminTransitionPayload = {
  to: Exclude<ContractStatus, "proposed">
  note?: string
  delivered_quantity?: number
  quality_adjustment_pct?: number
  escrow_resolution?: "refund_buyer" | "release_seller"
}

export const useForwardContracts = () =>
  useQuery({
    queryKey: forwardContractKeys.lists(),
    queryFn: async () =>
      (await client.admin.forwardContracts.query()) as { forward_contracts: ForwardContract[]; count: number },
  })

export const useForwardContract = (id: string) =>
  useQuery({
    queryKey: forwardContractKeys.detail(id),
    queryFn: async () =>
      (await client.admin.forwardContracts.$id.query({ $id: id })) as { forward_contract: ForwardContract },
  })

const useInvalidate = () => {
  const queryClient = useQueryClient()
  return (id: string) => {
    queryClient.invalidateQueries({ queryKey: forwardContractKeys.lists() })
    queryClient.invalidateQueries({ queryKey: forwardContractKeys.detail(id) })
  }
}

export const useTransitionForwardContract = (id: string) => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (payload: AdminTransitionPayload) =>
      client.admin.forwardContracts.$id.transition.mutate({ $id: id, ...payload }),
    onSuccess: () => invalidate(id),
  })
}

export const useAddForwardContractNote = (id: string) => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (note: string) => client.admin.forwardContracts.$id.notes.mutate({ $id: id, note }),
    onSuccess: () => invalidate(id),
  })
}

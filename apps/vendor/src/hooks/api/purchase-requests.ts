import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { queryKeysFactory } from "@mercurjs/dashboard-shared"
import { client } from "../../lib/client"
import { notifyModeration } from "../../lib/trust"
import type { PurchaseRequest } from "../../lib/purchase-requests"

export const purchaseRequestKeys = queryKeysFactory("purchase_requests")

export type CreateProposalPayload = {
  product_id: string
  quantity: number
  price_per_unit: number
  advance_percentage: number
  harvest_window_start: string
  harvest_window_end: string
  notes?: string
}

export const usePurchaseRequests = () =>
  useQuery({
    queryKey: purchaseRequestKeys.lists(),
    queryFn: async () =>
      (await client.vendor.purchaseRequests.query()) as { purchase_requests: PurchaseRequest[]; count: number },
  })

export const usePurchaseRequest = (id: string) =>
  useQuery({
    queryKey: purchaseRequestKeys.detail(id),
    queryFn: async () =>
      (await client.vendor.purchaseRequests.$id.query({ $id: id })) as { purchase_request: PurchaseRequest },
  })

const useInvalidate = () => {
  const queryClient = useQueryClient()
  return (id: string) => {
    queryClient.invalidateQueries({ queryKey: purchaseRequestKeys.lists() })
    queryClient.invalidateQueries({ queryKey: purchaseRequestKeys.detail(id) })
  }
}

export const useCreateProposal = (requestId: string) => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (payload: CreateProposalPayload) =>
      client.vendor.purchaseRequests.$id.proposals.mutate({ $id: requestId, ...payload }),
    onSuccess: (res) => {
      notifyModeration(res)
      invalidate(requestId)
    },
  })
}

export const useWithdrawProposal = (requestId: string) => {
  const invalidate = useInvalidate()
  return useMutation({
    mutationFn: (proposalId: string) =>
      client.vendor.purchaseRequests.$id.proposals.$proposalId.withdraw.mutate({
        $id: requestId,
        $proposalId: proposalId,
      }),
    onSuccess: () => invalidate(requestId),
  })
}

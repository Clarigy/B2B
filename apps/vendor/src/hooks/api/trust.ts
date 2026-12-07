import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "../../lib/client"
import type { ServiceType, Terms } from "../../lib/trust"
import { forwardContractKeys } from "./forward-contracts"

const TERMS_KEY = ["vendor_terms"]

export const useTerms = () =>
  useQuery({
    queryKey: TERMS_KEY,
    queryFn: async () => (await client.vendor.terms.query()) as { terms: Terms },
  })

export const useAcceptTerms = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => client.vendor.terms.accept.mutate({}),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TERMS_KEY }),
  })
}

export const useRequestService = (contractId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: { type: ServiceType; notes?: string }) =>
      client.vendor.forwardContracts.$id.services.mutate({ $id: contractId, ...payload }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: forwardContractKeys.detail(contractId) }),
  })
}

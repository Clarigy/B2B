import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { client } from "../../lib/client"
import type { ServiceStatus } from "../../lib/trust"
import { forwardContractKeys } from "./forward-contracts"

export type ViolationActor = {
  actor_type: "seller" | "customer"
  actor_id: string
  name: string
  total: number
  recent: number
  last_at: string
  kinds: string[]
  alert: boolean
}

export type Violation = {
  id: string
  actor_type: "seller" | "customer"
  actor_id: string
  context: string
  kinds: string[]
  original_text: string
  redacted_text: string
  created_at: string
}

export const useContactViolations = () =>
  useQuery({
    queryKey: ["admin_contact_violations"],
    queryFn: async () =>
      (await client.admin.contactViolations.query()) as {
        alert_threshold: number
        alert_window_days: number
        actors: ViolationActor[]
        violations: Violation[]
      },
  })

export const useUpdateService = (contractId: string) => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (p: { id: string; status?: ServiceStatus; provider?: string; operator_note?: string }) => {
      const { id, ...body } = p
      return client.admin.serviceRequests.$id.mutate({ $id: id, ...body })
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: forwardContractKeys.detail(contractId) }),
  })
}

import { useQuery } from "@tanstack/react-query"
import { queryKeysFactory } from "@mercurjs/dashboard-shared"
import { client } from "../../lib/client"
import type { PurchaseRequest } from "../../lib/purchase-requests"

export const purchaseRequestKeys = queryKeysFactory("purchase_requests")

export const usePurchaseRequests = () =>
  useQuery({
    queryKey: purchaseRequestKeys.lists(),
    queryFn: async () =>
      (await client.admin.purchaseRequests.query()) as { purchase_requests: PurchaseRequest[]; count: number },
  })

export const usePurchaseRequest = (id: string) =>
  useQuery({
    queryKey: purchaseRequestKeys.detail(id),
    queryFn: async () =>
      (await client.admin.purchaseRequests.$id.query({ $id: id })) as { purchase_request: PurchaseRequest },
  })

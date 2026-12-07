import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { queryKeysFactory } from "@mercurjs/dashboard-shared"
import { client } from "../../lib/client"
import type { Quote } from "../../lib/quotes"
import { notifyModeration } from "../../lib/trust"

export const quoteKeys = queryKeysFactory("quotes")

export const useQuotes = () =>
  useQuery({
    queryKey: quoteKeys.lists(),
    queryFn: async () => (await client.vendor.quotes.query()) as { quotes: Quote[]; count: number },
  })

export const useQuote = (id: string) =>
  useQuery({
    queryKey: quoteKeys.detail(id),
    queryFn: async () => (await client.vendor.quotes.$id.query({ $id: id })) as { quote: Quote },
  })

const useInvalidate = (id: string) => {
  const qc = useQueryClient()
  return () => {
    qc.invalidateQueries({ queryKey: quoteKeys.lists() })
    qc.invalidateQueries({ queryKey: quoteKeys.detail(id) })
  }
}

export const useUpdateQuoteItem = (id: string) => {
  const onSuccess = useInvalidate(id)
  return useMutation({
    mutationFn: (p: { item_id: string; quantity: number; unit_price: number }) =>
      client.vendor.quotes.$id.items.$itemId.mutate({
        $id: id,
        $itemId: p.item_id,
        quantity: p.quantity,
        unit_price: p.unit_price,
      }),
    onSuccess,
  })
}

export const useQuoteDecision = (id: string) => {
  const onSuccess = useInvalidate(id)
  return useMutation({
    mutationFn: (action: "send" | "reject") =>
      action === "send"
        ? client.vendor.quotes.$id.send.mutate({ $id: id })
        : client.vendor.quotes.$id.reject.mutate({ $id: id }),
    onSuccess,
  })
}

export const useQuoteMessage = (id: string) => {
  const onSuccess = useInvalidate(id)
  return useMutation({
    mutationFn: (text: string) => client.vendor.quotes.$id.messages.mutate({ $id: id, text }),
    onSuccess: (res) => {
      notifyModeration(res)
      onSuccess()
    },
  })
}

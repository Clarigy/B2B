import { useQuery } from "@tanstack/react-query"
import { queryKeysFactory } from "@mercurjs/dashboard-shared"
import { client } from "../../lib/client"
import type { Quote } from "../../lib/quotes"

export const quoteKeys = queryKeysFactory("quotes")

export const useQuotes = () =>
  useQuery({
    queryKey: quoteKeys.lists(),
    queryFn: async () => (await client.admin.quotes.query()) as { quotes: Quote[]; count: number },
  })

export const useQuote = (id: string) =>
  useQuery({
    queryKey: quoteKeys.detail(id),
    queryFn: async () => (await client.admin.quotes.$id.query({ $id: id })) as { quote: Quote },
  })

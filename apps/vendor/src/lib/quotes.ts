export type QuoteStatus = "pending_merchant" | "pending_customer" | "accepted" | "customer_rejected" | "merchant_rejected"

export type QuoteItem = {
  id: string
  title: string
  subtitle: string | null
  thumbnail: string | null
  quantity: number
  unit_price: number
  subtotal: number
}

export type QuoteMessage = {
  id: string
  text: string
  author_type: "customer" | "seller" | "admin"
  created_at: string
}

export type Quote = {
  id: string
  status: QuoteStatus
  draft_order_id: string
  currency_code: string
  total: number
  item_count: number
  created_at: string
  updated_at: string
  seller?: { id: string; name: string }
  customer?: { id: string; alias?: string; email?: string; company_name?: string | null }
  items?: QuoteItem[]
  messages: QuoteMessage[]
}

export const QUOTE_STATUS_COLOR: Record<QuoteStatus, "green" | "red" | "blue" | "orange" | "grey"> = {
  pending_merchant: "orange",
  pending_customer: "blue",
  accepted: "green",
  customer_rejected: "red",
  merchant_rejected: "grey",
}

export const quoteBuyerName = (q: Quote) =>
  q.customer?.alias ?? q.customer?.company_name ?? q.customer?.email ?? "-"

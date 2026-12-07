import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { maskCustomer } from "./trust"

const FIELDS = [
  "id", "status", "seller_id", "customer_id", "cart_id", "draft_order_id", "order_change_id", "created_at", "updated_at",
  "seller.id", "seller.name",
  "customer.id", "customer.email", "customer.company_name",
  "messages.id", "messages.text", "messages.author_type", "messages.author_id", "messages.item_id", "messages.created_at",
]

/**
 * Cotizaciones con el pedido en vista previa (precios ya ajustados por el vendedor).
 * Si se filtra por vendedor (panel del vendedor), el comprador aparece con alias hasta que acepta.
 */
export const loadQuotes = async (scope: any, filters: Record<string, unknown>, withPreview = false) => {
  const query = scope.resolve(ContainerRegistrationKeys.QUERY)
  const orderModule = scope.resolve(Modules.ORDER)
  const { data } = await query.graph({
    entity: "quote",
    fields: FIELDS,
    filters,
    pagination: { order: { created_at: "DESC" }, skip: 0, take: 200 },
  })
  return Promise.all(
    data.map(async (q: any) => {
      const { currency_code } = await orderModule.retrieveOrder(q.draft_order_id, { select: ["id", "currency_code"] })
      const preview: any = await orderModule.previewOrderChange(q.draft_order_id).catch(() => null)
      const order = preview ?? (await orderModule.retrieveOrder(q.draft_order_id, { relations: ["items"] }))
      const items = (order.items ?? []).map((i: any) => ({
        id: i.id,
        title: i.title,
        subtitle: i.subtitle,
        thumbnail: i.thumbnail,
        quantity: Number(i.quantity),
        unit_price: Number(i.unit_price),
        original_unit_price: Number(i.detail?.unit_price ?? i.raw_unit_price?.value ?? i.unit_price),
        subtotal: Number(i.quantity) * Number(i.unit_price),
      }))
      const vendorView = filters.seller_id != null && q.status !== "accepted"
      return {
        ...q,
        customer: vendorView ? maskCustomer(q.customer ?? { id: q.customer_id }) : q.customer,
        currency_code,
        total: items.reduce((s: number, i: any) => s + i.subtotal, 0),
        item_count: items.length,
        items: withPreview ? items : undefined,
        messages: [...(q.messages ?? [])].sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        ),
      }
    })
  )
}

export const loadQuote = async (scope: any, filters: Record<string, unknown>) => {
  const [quote] = await loadQuotes(scope, filters, true)
  if (!quote) throw new MedusaError(MedusaError.Types.NOT_FOUND, `Cotización ${filters.id} no encontrada`)
  return quote
}

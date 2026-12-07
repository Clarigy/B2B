/*
  Cotizaciones adaptadas del Medusa B2B Starter (MIT) a un marketplace con varios vendedores.

  El comprador pide cotización de un carrito que puede tener ofertas de varios vendedores.
  Se crea una cotización por vendedor, cada una con un pedido borrador que contiene solo sus
  artículos. El vendedor ajusta precios y cantidades con la edición de pedidos de Medusa y la
  envía; el comprador la acepta (el borrador pasa a pedido real del vendedor) o la rechaza.
*/
import {
  beginOrderEditOrderWorkflow,
  cancelBeginOrderEditWorkflow,
  confirmOrderEditRequestWorkflow,
  createOrdersWorkflow,
  orderEditUpdateItemQuantityWorkflow,
  requestOrderEditRequestWorkflow,
} from "@medusajs/medusa/core-flows"
import { ContainerRegistrationKeys, MedusaError, Modules, OrderStatus } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { QUOTE_MODULE } from "../../modules/quote"
import type QuoteModuleService from "../../modules/quote/service"

const quotes = (c: any): QuoteModuleService => c.resolve(QUOTE_MODULE)

type QuoteStatus = "pending_merchant" | "pending_customer" | "accepted" | "customer_rejected" | "merchant_rejected"

const loadQuote = async (container: any, id: string, owner: { seller_id?: string; customer_id?: string }) => {
  const quote = await quotes(container).retrieveQuote(id).catch(() => null)
  const mine =
    quote &&
    (!owner.seller_id || quote.seller_id === owner.seller_id) &&
    (!owner.customer_id || quote.customer_id === owner.customer_id)
  if (!mine) throw new MedusaError(MedusaError.Types.NOT_FOUND, `Cotización ${id} no encontrada`)
  return quote!
}

const assertStatus = (status: string, allowed: QuoteStatus[], action: string) => {
  if (!allowed.includes(status as QuoteStatus)) {
    throw new MedusaError(MedusaError.Types.NOT_ALLOWED, `No se puede ${action} una cotización en estado ${status}`)
  }
}

// ---------- Pedir cotización (comprador) ----------

export const requestQuotesStep = createStep(
  "request-quotes-by-seller",
  async (input: { cart_id: string; customer_id: string }, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: [cart] } = await query.graph({
      entity: "cart",
      fields: [
        "id", "sales_channel_id", "currency_code", "region_id", "email", "customer_id", "completed_at",
        "shipping_address.*", "billing_address.*", "items.*", "items.offer.id", "items.offer.seller_id",
      ],
      filters: { id: input.cart_id },
    })
    if (!cart || cart.customer_id !== input.customer_id) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, "Carrito no encontrado")
    }
    if (cart.completed_at) throw new MedusaError(MedusaError.Types.NOT_ALLOWED, "El carrito ya fue comprado")
    if (!cart.items?.length) throw new MedusaError(MedusaError.Types.INVALID_DATA, "El carrito está vacío")

    const bySeller = new Map<string, any[]>()
    for (const item of cart.items as any[]) {
      const sellerId = item.offer?.seller_id
      if (!sellerId) throw new MedusaError(MedusaError.Types.INVALID_DATA, `El artículo ${item.id} no tiene vendedor`)
      bySeller.set(sellerId, [...(bySeller.get(sellerId) ?? []), item])
    }

    const { data: [customer] } = await query.graph({
      entity: "customer", fields: ["id", "email"], filters: { id: input.customer_id },
    })

    const created: string[] = []
    const orders: string[] = []
    for (const [sellerId, items] of bySeller) {
      const { result: order } = await createOrdersWorkflow(container).run({
        input: {
          is_draft_order: true,
          status: OrderStatus.DRAFT,
          sales_channel_id: cart.sales_channel_id,
          email: customer?.email ?? cart.email,
          customer_id: input.customer_id,
          region_id: cart.region_id,
          currency_code: cart.currency_code,
          shipping_address: cart.shipping_address ?? undefined,
          billing_address: cart.billing_address ?? undefined,
          items: items.map((i) => ({
            title: i.title,
            subtitle: i.subtitle,
            thumbnail: i.thumbnail,
            variant_id: i.variant_id,
            product_id: i.product_id,
            quantity: i.quantity,
            unit_price: i.unit_price,
            is_tax_inclusive: i.is_tax_inclusive,
            requires_shipping: i.requires_shipping,
            metadata: { ...(i.metadata ?? {}), offer_id: i.offer.id },
          })),
        } as any,
      })
      orders.push(order.id)
      const { result: change } = await beginOrderEditOrderWorkflow(container).run({
        input: { order_id: order.id, description: "Cotización", internal_note: "", metadata: {} } as any,
      })
      const quote = await quotes(container).createQuotes({
        seller_id: sellerId,
        customer_id: input.customer_id,
        cart_id: cart.id,
        draft_order_id: order.id,
        order_change_id: change.id,
      })
      created.push(quote.id)
    }
    return new StepResponse(created, { created, orders })
  },
  async (comp, { container }) => {
    if (!comp) return
    if (comp.created.length) await quotes(container).deleteQuotes(comp.created)
    const orderModule = container.resolve(Modules.ORDER)
    if (comp.orders.length) await orderModule.deleteOrders(comp.orders)
  }
)

export const requestQuotesWorkflow = createWorkflow(
  "request-quotes-by-seller",
  (input: { cart_id: string; customer_id: string }) => new WorkflowResponse(requestQuotesStep(input))
)

// ---------- Ajustar un artículo (vendedor) ----------

const updateQuoteItemStep = createStep(
  "update-quote-item",
  async (input: { quote_id: string; seller_id: string; item_id: string; quantity: number; unit_price: number }, { container }) => {
    const quote = await loadQuote(container, input.quote_id, { seller_id: input.seller_id })
    assertStatus(quote.status, ["pending_merchant"], "editar")
    await orderEditUpdateItemQuantityWorkflow(container).run({
      input: {
        order_id: quote.draft_order_id,
        items: [{ id: input.item_id, quantity: input.quantity, unit_price: input.unit_price }],
      } as any,
    })
    return new StepResponse(quote)
  }
)

export const updateQuoteItemWorkflow = createWorkflow(
  "update-quote-item",
  (input: { quote_id: string; seller_id: string; item_id: string; quantity: number; unit_price: number }) =>
    new WorkflowResponse(updateQuoteItemStep(input))
)

// ---------- Enviar al comprador / rechazar (vendedor) ----------

const sellerDecisionStep = createStep(
  "seller-quote-decision",
  async (input: { quote_id: string; seller_id: string; actor_id: string; action: "send" | "reject" }, { container }) => {
    const quote = await loadQuote(container, input.quote_id, { seller_id: input.seller_id })
    assertStatus(quote.status, ["pending_merchant"], input.action === "send" ? "enviar" : "rechazar")
    if (input.action === "send") {
      await requestOrderEditRequestWorkflow(container).run({
        input: { order_id: quote.draft_order_id, requested_by: input.actor_id },
      })
    }
    const status: QuoteStatus = input.action === "send" ? "pending_customer" : "merchant_rejected"
    return new StepResponse(await quotes(container).updateQuotes({ id: quote.id, status }))
  }
)

export const sellerQuoteDecisionWorkflow = createWorkflow(
  "seller-quote-decision",
  (input: { quote_id: string; seller_id: string; actor_id: string; action: "send" | "reject" }) =>
    new WorkflowResponse(sellerDecisionStep(input))
)

// ---------- Aceptar / rechazar (comprador) ----------

const customerDecisionStep = createStep(
  "customer-quote-decision",
  async (input: { quote_id: string; customer_id: string; action: "accept" | "reject" }, { container }) => {
    const quote = await loadQuote(container, input.quote_id, { customer_id: input.customer_id })
    assertStatus(quote.status, ["pending_customer"], input.action === "accept" ? "aceptar" : "rechazar")

    if (input.action === "reject") {
      await cancelBeginOrderEditWorkflow(container).run({ input: { order_id: quote.draft_order_id } }).catch(() => undefined)
      return new StepResponse(await quotes(container).updateQuotes({ id: quote.id, status: "customer_rejected" }))
    }

    await confirmOrderEditRequestWorkflow(container).run({
      input: { order_id: quote.draft_order_id, confirmed_by: input.customer_id },
    })
    const orderModule = container.resolve(Modules.ORDER)
    await orderModule.updateOrders(quote.draft_order_id, { is_draft_order: false, status: OrderStatus.PENDING } as any)

    // El pedido queda del vendedor y cada artículo enlazado a su oferta, como en el checkout de Mercur.
    const link = container.resolve(ContainerRegistrationKeys.LINK)
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data: [order] } = await query.graph({
      entity: "order", fields: ["id", "items.id", "items.metadata"], filters: { id: quote.draft_order_id },
    })
    await link.create([
      { [Modules.ORDER]: { order_id: order.id }, seller: { seller_id: quote.seller_id } },
      ...(order.items ?? [])
        .filter((i: any) => i?.metadata?.offer_id)
        .map((i: any) => ({ [Modules.ORDER]: { order_line_item_id: i.id }, offer: { offer_id: i.metadata.offer_id } })),
    ] as any)
    return new StepResponse(await quotes(container).updateQuotes({ id: quote.id, status: "accepted" }))
  }
)

export const customerQuoteDecisionWorkflow = createWorkflow(
  "customer-quote-decision",
  (input: { quote_id: string; customer_id: string; action: "accept" | "reject" }) =>
    new WorkflowResponse(customerDecisionStep(input))
)

// ---------- Mensajes ----------

const addMessageStep = createStep(
  "add-quote-message",
  async (
    input: { quote_id: string; text: string; author_type: "customer" | "seller" | "admin"; author_id: string; owner: { seller_id?: string; customer_id?: string }; item_id?: string },
    { container }
  ) => {
    const quote = await loadQuote(container, input.quote_id, input.owner)
    const msg = await quotes(container).createQuoteMessages({
      quote_id: quote.id, text: input.text, author_type: input.author_type, author_id: input.author_id, item_id: input.item_id ?? null,
    } as any)
    return new StepResponse(msg, msg.id)
  },
  async (id, { container }) => {
    if (id) await quotes(container).deleteQuoteMessages(id)
  }
)

export const addQuoteMessageWorkflow = createWorkflow(
  "add-quote-message",
  (input: { quote_id: string; text: string; author_type: "customer" | "seller" | "admin"; author_id: string; owner: { seller_id?: string; customer_id?: string }; item_id?: string }) =>
    new WorkflowResponse(addMessageStep(input))
)

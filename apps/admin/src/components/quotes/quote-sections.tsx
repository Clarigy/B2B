import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Button, Container, Heading, Input, StatusBadge, Text, Textarea, toast } from "@medusajs/ui"
import { formatDateTime, formatMoney, formatNumber } from "../../lib/forward-contracts"
import { QUOTE_STATUS_COLOR, type Quote, type QuoteItem, type QuoteStatus } from "../../lib/quotes"

export const QuoteStatusBadge = ({ status }: { status: QuoteStatus }) => {
  const { t } = useTranslation()
  return (
    <StatusBadge color={QUOTE_STATUS_COLOR[status]} data-testid="quote-status">
      {t(`quotes.status.${status}`)}
    </StatusBadge>
  )
}

// Columnas fijas: producto, cantidad, precio, subtotal, acción.
const GRID = { gridTemplateColumns: "minmax(0,5fr) minmax(0,2fr) minmax(0,2fr) minmax(0,2fr) minmax(0,1fr)" }

const ItemRow = ({
  item,
  currency,
  editable,
  onSave,
}: {
  item: QuoteItem
  currency: string
  editable: boolean
  onSave?: (p: { item_id: string; quantity: number; unit_price: number }) => Promise<unknown>
}) => {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const [qty, setQty] = useState(String(item.quantity))
  const [price, setPrice] = useState(String(item.unit_price))
  const [saving, setSaving] = useState(false)
  const dirty = Number(qty) !== item.quantity || Number(price) !== item.unit_price

  const save = async () => {
    if (!onSave) return
    setSaving(true)
    try {
      await onSave({ item_id: item.id, quantity: Number(qty), unit_price: Number(price) })
      toast.success(t("quotes.items.saved"))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("forwardContracts.actions.updateError"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid items-center gap-x-3 px-6 py-3" style={GRID} data-testid="quote-item">
      <div >
        <Text size="small" weight="plus">
          {item.title}
        </Text>
        {item.subtitle && (
          <Text size="small" className="text-ui-fg-subtle">
            {item.subtitle}
          </Text>
        )}
      </div>
      {editable ? (
        <>
          <Input  size="small" type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} aria-label={t("quotes.items.quantity")} data-testid="quote-item-quantity" />
          <Input  size="small" type="number" min="0" value={price} onChange={(e) => setPrice(e.target.value)} aria-label={t("quotes.items.unitPrice")} data-testid="quote-item-price" />
        </>
      ) : (
        <>
          <Text size="small" >{formatNumber(item.quantity, lng)}</Text>
          <Text size="small" >{formatMoney(item.unit_price, lng, currency)}</Text>
        </>
      )}
      <Text size="small" className="text-right">
        {formatMoney(editable ? Number(qty) * Number(price) : item.subtotal, lng, currency)}
      </Text>
      <div className="flex justify-end">
        {editable && dirty && (
          <Button size="small" variant="secondary" isLoading={saving} onClick={save} data-testid="quote-item-save">
            {t("quotes.items.save")}
          </Button>
        )}
      </div>
    </div>
  )
}

export const QuoteItemsSection = ({
  quote,
  editable,
  onSave,
}: {
  quote: Quote
  editable: boolean
  onSave?: (p: { item_id: string; quantity: number; unit_price: number }) => Promise<unknown>
}) => {
  const { t, i18n } = useTranslation()
  return (
    <Container className="divide-y p-0" data-testid="quote-items">
      <div className="px-6 py-4">
        <Heading level="h2">{t("quotes.items.heading")}</Heading>
        {editable && (
          <Text size="small" className="text-ui-fg-subtle">
            {t("quotes.items.editHint")}
          </Text>
        )}
      </div>
      <div className="text-ui-fg-subtle grid gap-x-3 px-6 py-2" style={GRID}>
        <Text size="xsmall" >{t("quotes.items.product")}</Text>
        <Text size="xsmall" >{t("quotes.items.quantity")}</Text>
        <Text size="xsmall" >{t("quotes.items.unitPrice")}</Text>
        <Text size="xsmall" className="text-right">{t("quotes.items.subtotal")}</Text>
      </div>
      {(quote.items ?? []).map((item) => (
        <ItemRow key={`${item.id}-${item.quantity}-${item.unit_price}`} item={item} currency={quote.currency_code} editable={editable} onSave={onSave} />
      ))}
      <div className="flex items-center justify-between px-6 py-4">
        <Text size="small" weight="plus">{t("quotes.items.total")}</Text>
        <Text size="small" weight="plus" data-testid="quote-total">
          {formatMoney(quote.total, i18n.language, quote.currency_code)}
        </Text>
      </div>
    </Container>
  )
}

export const QuoteMessagesSection = ({
  quote,
  onSend,
  sending,
}: {
  quote: Quote
  onSend?: (text: string) => Promise<unknown>
  sending?: boolean
}) => {
  const { t, i18n } = useTranslation()
  const [text, setText] = useState("")
  const send = async () => {
    if (!onSend || !text.trim()) return
    try {
      await onSend(text.trim())
      setText("")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("forwardContracts.actions.updateError"))
    }
  }
  return (
    <Container className="divide-y p-0" data-testid="quote-messages">
      <div className="px-6 py-4">
        <Heading level="h2">{t("quotes.messages.heading")}</Heading>
      </div>
      {quote.messages.length === 0 ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">{t("quotes.messages.empty")}</Text>
        </div>
      ) : (
        quote.messages.map((m) => (
          <div key={m.id} className="px-6 py-3">
            <Text size="xsmall" className="text-ui-fg-subtle">
              {t(`quotes.messages.author.${m.author_type}`)} · {formatDateTime(m.created_at, i18n.language)}
            </Text>
            <Text size="small">{m.text}</Text>
          </div>
        ))
      )}
      {onSend && (
        <div className="flex flex-col gap-y-2 px-6 py-4">
          <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={t("quotes.messages.placeholder")} data-testid="quote-message-input" />
          <div className="flex justify-end">
            <Button size="small" variant="secondary" onClick={send} isLoading={sending} disabled={!text.trim()}>
              {t("quotes.messages.send")}
            </Button>
          </div>
        </div>
      )}
    </Container>
  )
}

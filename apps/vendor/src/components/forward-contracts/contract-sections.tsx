import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Button, Container, Heading, Text, Textarea, toast } from "@medusajs/ui"
import { SectionRow } from "@mercurjs/dashboard-shared"
import {
  buyerName,
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  type ForwardContract,
} from "../../lib/forward-contracts"

export const ContractTermsSection = ({ contract }: { contract: ForwardContract }) => {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  return (
    <Container className="divide-y p-0" data-testid="forward-contract-terms">
      <div className="px-6 py-4">
        <Heading level="h2">{t("forwardContracts.sections.terms")}</Heading>
      </div>
      <SectionRow title={t("forwardContracts.fields.product")} value={contract.product?.title ?? "-"} />
      <SectionRow title={t("forwardContracts.fields.producer")} value={contract.seller?.name ?? "-"} />
      <SectionRow title={t("forwardContracts.fields.buyer")} value={buyerName(contract)} />
      <SectionRow
        title={t("forwardContracts.fields.quantity")}
        value={`${formatNumber(contract.quantity, lng)} ${contract.unit}`}
      />
      <SectionRow
        title={t("forwardContracts.fields.pricePerUnit")}
        value={formatMoney(contract.price_per_unit, lng, contract.currency_code)}
      />
      <SectionRow title={t("forwardContracts.fields.minQuality")} value={contract.min_quality || "-"} />
      <SectionRow
        title={t("forwardContracts.fields.harvestWindow")}
        value={t("forwardContracts.range", {
          from: formatDate(contract.harvest_window_start, lng),
          to: formatDate(contract.harvest_window_end, lng),
        })}
      />
      <SectionRow title={t("forwardContracts.fields.deliveryLocation")} value={contract.delivery_location ?? "-"} />
    </Container>
  )
}

export const ContractAmountsSection = ({ contract }: { contract: ForwardContract }) => {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const cur = contract.currency_code
  return (
    <Container className="divide-y p-0" data-testid="forward-contract-amounts">
      <div className="px-6 py-4">
        <Heading level="h2">{t("forwardContracts.sections.amounts")}</Heading>
      </div>
      <SectionRow title={t("forwardContracts.fields.totalAmount")} value={formatMoney(contract.total_amount, lng, cur)} />
      <SectionRow
        title={t("forwardContracts.fields.advance", { pct: contract.advance_percentage })}
        value={formatMoney(contract.advance_amount, lng, cur)}
      />
      <SectionRow
        title={t("forwardContracts.fields.deliveredQuantity")}
        value={
          contract.delivered_quantity != null
            ? `${formatNumber(contract.delivered_quantity, lng)} ${contract.unit}`
            : "-"
        }
      />
      <SectionRow
        title={t("forwardContracts.fields.qualityAdjustment")}
        value={contract.quality_adjustment_pct != null ? `${contract.quality_adjustment_pct}%` : "-"}
      />
      <SectionRow title={t("forwardContracts.fields.finalAmount")} value={formatMoney(contract.final_amount, lng, cur)} />
      <SectionRow title={t("forwardContracts.fields.balanceDue")} value={formatMoney(contract.balance_due, lng, cur)} />
    </Container>
  )
}

type HistoryProps = {
  contract: ForwardContract
  onAddNote: (note: string) => Promise<unknown>
  isAdding: boolean
}

export const ContractHistorySection = ({ contract, onAddNote, isAdding }: HistoryProps) => {
  const { t, i18n } = useTranslation()
  const [note, setNote] = useState("")
  const events = [...(contract.events ?? [])].reverse()

  const submit = async () => {
    if (!note.trim()) return
    try {
      await onAddNote(note.trim())
      setNote("")
      toast.success(t("forwardContracts.history.noteAdded"))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("forwardContracts.history.noteError"))
    }
  }

  return (
    <Container className="divide-y p-0" data-testid="forward-contract-history">
      <div className="px-6 py-4">
        <Heading level="h2">{t("forwardContracts.sections.history")}</Heading>
      </div>
      <div className="flex flex-col gap-y-2 px-6 py-4">
        <Textarea
          placeholder={t("forwardContracts.history.placeholder")}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          data-testid="forward-contract-note-input"
        />
        <div className="flex justify-end">
          <Button
            size="small"
            variant="secondary"
            onClick={submit}
            isLoading={isAdding}
            disabled={!note.trim()}
            data-testid="forward-contract-note-submit"
          >
            {t("forwardContracts.history.addNote")}
          </Button>
        </div>
      </div>
      {events.map((e) => {
        const changed = e.from_status !== e.to_status
        return (
          <div key={e.id} className="flex flex-col gap-y-1 px-6 py-3">
            <div className="flex items-center justify-between gap-x-2">
              <Text size="small" weight="plus" leading="compact">
                {changed ? t(`forwardContracts.status.${e.to_status}`) : t("forwardContracts.history.note")}
              </Text>
              <Text size="xsmall" className="text-ui-fg-subtle">
                {formatDateTime(e.created_at, i18n.language)}
              </Text>
            </div>
            {e.note && (
              <Text size="small" className="text-ui-fg-subtle">
                {e.note}
              </Text>
            )}
          </div>
        )
      })}
    </Container>
  )
}

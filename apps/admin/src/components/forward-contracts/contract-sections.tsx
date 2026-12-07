import { useState } from "react"
import { Button, Container, Heading, Text, Textarea, toast } from "@medusajs/ui"
import { SectionRow } from "@mercurjs/dashboard-shared"
import {
  buyerName,
  formatDate,
  formatDateTime,
  formatMoney,
  formatNumber,
  STATUS,
  type ForwardContract,
} from "../../lib/forward-contracts"

export const ContractTermsSection = ({ contract }: { contract: ForwardContract }) => (
  <Container className="divide-y p-0" data-testid="forward-contract-terms">
    <div className="px-6 py-4">
      <Heading level="h2">Términos</Heading>
    </div>
    <SectionRow title="Producto" value={contract.product?.title ?? "-"} />
    <SectionRow title="Productor" value={contract.seller?.name ?? "-"} />
    <SectionRow title="Comprador" value={buyerName(contract)} />
    <SectionRow title="Cantidad" value={`${formatNumber(contract.quantity)} ${contract.unit}`} />
    <SectionRow title="Precio por unidad" value={formatMoney(contract.price_per_unit, contract.currency_code)} />
    <SectionRow title="Calidad mínima" value={contract.min_quality || "-"} />
    <SectionRow
      title="Ventana de cosecha"
      value={`${formatDate(contract.harvest_window_start)} a ${formatDate(contract.harvest_window_end)}`}
    />
    <SectionRow title="Lugar de entrega" value={contract.delivery_location ?? "-"} />
  </Container>
)

export const ContractAmountsSection = ({ contract }: { contract: ForwardContract }) => {
  const cur = contract.currency_code
  return (
    <Container className="divide-y p-0" data-testid="forward-contract-amounts">
      <div className="px-6 py-4">
        <Heading level="h2">Montos</Heading>
      </div>
      <SectionRow title="Valor pactado" value={formatMoney(contract.total_amount, cur)} />
      <SectionRow
        title={`Anticipo (${contract.advance_percentage}%)`}
        value={formatMoney(contract.advance_amount, cur)}
      />
      <SectionRow
        title="Cantidad entregada"
        value={
          contract.delivered_quantity != null ? `${formatNumber(contract.delivered_quantity)} ${contract.unit}` : "-"
        }
      />
      <SectionRow
        title="Ajuste por calidad"
        value={contract.quality_adjustment_pct != null ? `${contract.quality_adjustment_pct}%` : "-"}
      />
      <SectionRow title="Valor final" value={formatMoney(contract.final_amount, cur)} />
      <SectionRow title="Saldo a pagar al productor" value={formatMoney(contract.balance_due, cur)} />
    </Container>
  )
}

type HistoryProps = {
  contract: ForwardContract
  onAddNote: (note: string) => Promise<unknown>
  isAdding: boolean
}

export const ContractHistorySection = ({ contract, onAddNote, isAdding }: HistoryProps) => {
  const [note, setNote] = useState("")
  const events = [...(contract.events ?? [])].reverse()

  const submit = async () => {
    if (!note.trim()) return
    try {
      await onAddNote(note.trim())
      setNote("")
      toast.success("Nota agregada")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo agregar la nota")
    }
  }

  return (
    <Container className="divide-y p-0" data-testid="forward-contract-history">
      <div className="px-6 py-4">
        <Heading level="h2">Seguimiento</Heading>
      </div>
      <div className="flex flex-col gap-y-2 px-6 py-4">
        <Textarea
          placeholder="Ej.: floración buena en el lote 3"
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
            Agregar nota
          </Button>
        </div>
      </div>
      {events.map((e) => {
        const changed = e.from_status !== e.to_status
        return (
          <div key={e.id} className="flex flex-col gap-y-1 px-6 py-3">
            <div className="flex items-center justify-between gap-x-2">
              <Text size="small" weight="plus" leading="compact">
                {changed ? STATUS[e.to_status].label : "Nota"}
              </Text>
              <Text size="xsmall" className="text-ui-fg-subtle">
                {formatDateTime(e.created_at)}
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

import { useState } from "react"
import { useParams } from "react-router-dom"
import { Button, Container, Heading, Input, Label, Text, toast, usePrompt } from "@medusajs/ui"
import { TwoColumnPage, TwoColumnPageSkeleton } from "@mercurjs/dashboard-shared"
import {
  type AdminTransitionPayload,
  useAddForwardContractNote,
  useForwardContract,
  useTransitionForwardContract,
} from "../../../hooks/api/forward-contracts"
import { ContractStatusBadge } from "../../../components/forward-contracts/contract-status-badge"
import {
  ContractAmountsSection,
  ContractHistorySection,
  ContractTermsSection,
} from "../../../components/forward-contracts/contract-sections"
import {
  buyerName,
  formatMoney,
  TRANSITION_LABEL,
  type ContractStatus,
  type ForwardContract,
} from "../../../lib/forward-contracts"

export const handle = {
  breadcrumb: () => "Detalle del contrato",
}

const DESTRUCTIVE: ContractStatus[] = ["cancelled", "defaulted"]

type DeliveryProps = {
  contract: ForwardContract
  onSubmit: (p: AdminTransitionPayload) => Promise<void>
  isLoading: boolean
}

const DeliverySection = ({ contract, onSubmit, isLoading }: DeliveryProps) => {
  const [qty, setQty] = useState(String(contract.quantity))
  const [pct, setPct] = useState("0")
  const preview = Math.round(Number(qty) * Number(contract.price_per_unit) * (1 + Number(pct) / 100))

  return (
    <Container className="divide-y p-0" data-testid="forward-contract-delivery">
      <div className="px-6 py-4">
        <Heading level="h2">Registrar entrega</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Peso verificado y ajuste por calidad. El saldo se calcula descontando el anticipo.
        </Text>
      </div>
      <div className="grid grid-cols-1 gap-4 px-6 py-4 md:grid-cols-2">
        <div className="flex flex-col gap-y-2">
          <Label size="small">Cantidad entregada ({contract.unit})</Label>
          <Input type="number" value={qty} onChange={(e) => setQty(e.target.value)} data-testid="delivery-quantity" />
        </div>
        <div className="flex flex-col gap-y-2">
          <Label size="small">Ajuste por calidad (%)</Label>
          <Input type="number" value={pct} onChange={(e) => setPct(e.target.value)} data-testid="delivery-quality" />
        </div>
      </div>
      <div className="flex items-center justify-between px-6 py-4">
        <Text size="small" className="text-ui-fg-subtle">
          Valor final estimado {formatMoney(Number.isFinite(preview) ? preview : 0, contract.currency_code)}
        </Text>
        <Button
          size="small"
          isLoading={isLoading}
          onClick={() =>
            onSubmit({ to: "delivered", delivered_quantity: Number(qty), quality_adjustment_pct: Number(pct) })
          }
          data-testid="forward-contract-transition-delivered"
        >
          {TRANSITION_LABEL.delivered}
        </Button>
      </div>
    </Container>
  )
}

const AdminForwardContractDetailPage = () => {
  const { id = "" } = useParams()
  const { data, isLoading, isError, error } = useForwardContract(id)
  const transition = useTransitionForwardContract(id)
  const addNote = useAddForwardContractNote(id)
  const prompt = usePrompt()

  if (isError) throw error
  if (isLoading || !data) return <TwoColumnPageSkeleton mainSections={2} sidebarSections={1} />

  const contract = data.forward_contract

  const run = async (payload: AdminTransitionPayload) => {
    if (DESTRUCTIVE.includes(payload.to)) {
      const ok = await prompt({
        title: TRANSITION_LABEL[payload.to],
        description: "Esta acción no se puede deshacer.",
        confirmText: "Confirmar",
        cancelText: "Volver",
      })
      if (!ok) return
    }
    try {
      await transition.mutateAsync(payload)
      toast.success("Contrato actualizado")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo actualizar")
    }
  }

  const buttons = contract.allowed_transitions.filter(
    (to): to is AdminTransitionPayload["to"] => to !== "delivered" && to !== "proposed"
  )

  return (
    <TwoColumnPage data={contract}>
      <TwoColumnPage.Main>
        <Container className="divide-y p-0">
          <div className="flex items-center justify-between gap-x-4 px-6 py-4">
            <div>
              <Heading>{contract.product?.title}</Heading>
              <Text size="small" className="text-ui-fg-subtle">
                {contract.seller?.name} para {buyerName(contract)}
              </Text>
            </div>
            <ContractStatusBadge status={contract.status} />
          </div>
          {buttons.length > 0 && (
            <div className="flex flex-wrap items-center justify-end gap-2 px-6 py-4">
              {buttons.map((to) => (
                <Button
                  key={to}
                  size="small"
                  variant={DESTRUCTIVE.includes(to) ? "danger" : "primary"}
                  onClick={() => run({ to })}
                  isLoading={transition.isPending && transition.variables?.to === to}
                  data-testid={`forward-contract-transition-${to}`}
                >
                  {TRANSITION_LABEL[to]}
                </Button>
              ))}
            </div>
          )}
        </Container>
        {contract.allowed_transitions.includes("delivered") && (
          <DeliverySection
            contract={contract}
            onSubmit={run}
            isLoading={transition.isPending && transition.variables?.to === "delivered"}
          />
        )}
        <ContractTermsSection contract={contract} />
        <ContractAmountsSection contract={contract} />
      </TwoColumnPage.Main>
      <TwoColumnPage.Sidebar>
        <ContractHistorySection
          contract={contract}
          onAddNote={(note) => addNote.mutateAsync(note)}
          isAdding={addNote.isPending}
        />
      </TwoColumnPage.Sidebar>
    </TwoColumnPage>
  )
}

export default AdminForwardContractDetailPage

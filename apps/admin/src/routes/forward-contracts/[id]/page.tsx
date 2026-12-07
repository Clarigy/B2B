import { useState } from "react"
import { useParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Button, Container, Heading, Input, Label, Select, Text, toast, usePrompt } from "@medusajs/ui"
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
  type ContractStatus,
  type ForwardContract,
} from "../../../lib/forward-contracts"

import {
  CommissionEscrowSection,
  ContactSection,
  ReputationSection,
  ServicesManageSection,
} from "../../../components/trust/trust-sections"
import { useUpdateService } from "../../../hooks/api/trust"

const Breadcrumb = () => {
  const { t } = useTranslation()
  return <>{t("forwardContracts.detail")}</>
}

export const handle = {
  breadcrumb: () => <Breadcrumb />,
}

const DESTRUCTIVE: ContractStatus[] = ["cancelled", "defaulted"]

type DeliveryProps = {
  contract: ForwardContract
  onSubmit: (p: AdminTransitionPayload) => Promise<void>
  isLoading: boolean
}

const DeliverySection = ({ contract, onSubmit, isLoading }: DeliveryProps) => {
  const { t, i18n } = useTranslation()
  const [qty, setQty] = useState(String(contract.quantity))
  const [pct, setPct] = useState("0")
  const preview = Math.round(Number(qty) * Number(contract.price_per_unit) * (1 + Number(pct) / 100))

  return (
    <Container className="divide-y p-0" data-testid="forward-contract-delivery">
      <div className="px-6 py-4">
        <Heading level="h2">{t("forwardContracts.delivery.heading")}</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          {t("forwardContracts.delivery.description")}
        </Text>
      </div>
      <div className="grid grid-cols-1 gap-4 px-6 py-4 md:grid-cols-2">
        <div className="flex flex-col gap-y-2">
          <Label size="small">{t("forwardContracts.delivery.quantity", { unit: contract.unit })}</Label>
          <Input type="number" value={qty} onChange={(e) => setQty(e.target.value)} data-testid="delivery-quantity" />
        </div>
        <div className="flex flex-col gap-y-2">
          <Label size="small">{t("forwardContracts.delivery.quality")}</Label>
          <Input type="number" value={pct} onChange={(e) => setPct(e.target.value)} data-testid="delivery-quality" />
        </div>
      </div>
      <div className="flex items-center justify-between px-6 py-4">
        <Text size="small" className="text-ui-fg-subtle">
          {t("forwardContracts.delivery.estimate", {
            value: formatMoney(Number.isFinite(preview) ? preview : 0, i18n.language, contract.currency_code),
          })}
        </Text>
        <Button
          size="small"
          isLoading={isLoading}
          onClick={() =>
            onSubmit({ to: "delivered", delivered_quantity: Number(qty), quality_adjustment_pct: Number(pct) })
          }
          data-testid="forward-contract-transition-delivered"
        >
          {t("forwardContracts.transitions.delivered")}
        </Button>
      </div>
    </Container>
  )
}

const AdminForwardContractDetailPage = () => {
  const { t } = useTranslation()
  const { id = "" } = useParams()
  const { data, isLoading, isError, error } = useForwardContract(id)
  const transition = useTransitionForwardContract(id)
  const addNote = useAddForwardContractNote(id)
  const updateService = useUpdateService(id)
  const [resolution, setResolution] = useState<"refund_buyer" | "release_seller">("refund_buyer")
  const prompt = usePrompt()

  if (isError) throw error
  if (isLoading || !data) return <TwoColumnPageSkeleton mainSections={2} sidebarSections={1} />

  const contract = data.forward_contract

  const run = async (payload: AdminTransitionPayload) => {
    if (DESTRUCTIVE.includes(payload.to)) {
      const ok = await prompt({
        title: t(`forwardContracts.transitions.${payload.to}`),
        description: t("forwardContracts.actions.irreversible"),
        confirmText: t("forwardContracts.actions.confirm"),
        cancelText: t("forwardContracts.actions.back"),
      })
      if (!ok) return
    }
    try {
      await transition.mutateAsync(
        payload.to === "defaulted" ? { ...payload, escrow_resolution: resolution } : payload
      )
      toast.success(t("forwardContracts.actions.updated"))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("forwardContracts.actions.updateError"))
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
                {t("forwardContracts.sellerForBuyer", { seller: contract.seller?.name, buyer: buyerName(contract) })}
              </Text>
            </div>
            <ContractStatusBadge status={contract.status} />
          </div>
          {buttons.includes("defaulted") && (
            <div className="flex items-center justify-between gap-x-4 px-6 py-4">
              <Text size="small" className="text-ui-fg-subtle">
                {t("trust.escrowResolution.label")}
              </Text>
              <Select value={resolution} onValueChange={(v) => setResolution(v as typeof resolution)}>
                <Select.Trigger className="w-56" data-testid="escrow-resolution">
                  <Select.Value />
                </Select.Trigger>
                <Select.Content>
                  <Select.Item value="refund_buyer">{t("trust.escrowResolution.refund_buyer")}</Select.Item>
                  <Select.Item value="release_seller">{t("trust.escrowResolution.release_seller")}</Select.Item>
                </Select.Content>
              </Select>
            </div>
          )}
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
                  {t(`forwardContracts.transitions.${to}`)}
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
        {contract.commission && contract.escrow && (
          <CommissionEscrowSection
            commission={contract.commission}
            escrow={contract.escrow}
            currency={contract.currency_code}
          />
        )}
        <ServicesManageSection
          services={contract.services ?? []}
          onSave={(sid, update) => updateService.mutateAsync({ id: sid, ...update })}
        />
      </TwoColumnPage.Main>
      <TwoColumnPage.Sidebar>
        <ContactSection title={t("trust.contact.sellerHeading")} contact={contract.seller_contact} revealed />
        <ReputationSection title={t("trust.reputation.sellerHeading")} reputation={contract.seller_reputation} />
        <ContactSection title={t("trust.contact.buyerHeading")} contact={contract.buyer_contact} revealed />
        <ReputationSection title={t("trust.reputation.buyerHeading")} reputation={contract.buyer_reputation} />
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

import { useParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Button, Container, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { TwoColumnPage, TwoColumnPageSkeleton } from "@mercurjs/dashboard-shared"
import {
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
import { buyerName, type ContractStatus } from "../../../lib/forward-contracts"

const Breadcrumb = () => {
  const { t } = useTranslation()
  return <>{t("forwardContracts.detail")}</>
}

export const handle = {
  breadcrumb: () => <Breadcrumb />,
}

const DESTRUCTIVE: ContractStatus[] = ["cancelled", "defaulted"]

const ForwardContractDetailPage = () => {
  const { t } = useTranslation()
  const { id = "" } = useParams()
  const { data, isLoading, isError, error } = useForwardContract(id)
  const transition = useTransitionForwardContract(id)
  const addNote = useAddForwardContractNote(id)
  const prompt = usePrompt()

  if (isError) throw error
  if (isLoading || !data) return <TwoColumnPageSkeleton mainSections={2} sidebarSections={1} />

  const contract = data.forward_contract

  const run = async (to: ContractStatus) => {
    if (DESTRUCTIVE.includes(to)) {
      const ok = await prompt({
        title: t(`forwardContracts.transitions.${to}`),
        description: t("forwardContracts.actions.irreversible"),
        confirmText: t("forwardContracts.actions.confirm"),
        cancelText: t("forwardContracts.actions.back"),
      })
      if (!ok) return
    }
    try {
      await transition.mutateAsync({ to })
      toast.success(t("forwardContracts.actions.updated"))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("forwardContracts.actions.updateError"))
    }
  }

  return (
    <TwoColumnPage data={contract}>
      <TwoColumnPage.Main>
        <Container className="divide-y p-0">
          <div className="flex items-center justify-between gap-x-4 px-6 py-4">
            <div>
              <Heading>{contract.product?.title}</Heading>
              <Text size="small" className="text-ui-fg-subtle">
                {t("forwardContracts.forBuyer", { buyer: buyerName(contract) })}
              </Text>
            </div>
            <ContractStatusBadge status={contract.status} />
          </div>
          {contract.allowed_transitions.length > 0 && (
            <div className="flex flex-wrap items-center justify-end gap-2 px-6 py-4">
              {contract.allowed_transitions.map((to) => (
                <Button
                  key={to}
                  size="small"
                  variant={DESTRUCTIVE.includes(to) ? "danger" : "primary"}
                  onClick={() => run(to)}
                  isLoading={transition.isPending && transition.variables?.to === to}
                  data-testid={`forward-contract-transition-${to}`}
                >
                  {t(`forwardContracts.transitions.${to}`)}
                </Button>
              ))}
            </div>
          )}
        </Container>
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

export default ForwardContractDetailPage

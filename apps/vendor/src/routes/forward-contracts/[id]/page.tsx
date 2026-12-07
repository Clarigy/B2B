import { useParams } from "react-router-dom"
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
import { buyerName, TRANSITION_LABEL, type ContractStatus } from "../../../lib/forward-contracts"

export const handle = {
  breadcrumb: () => "Detalle del contrato",
}

const DESTRUCTIVE: ContractStatus[] = ["cancelled", "defaulted"]

const ForwardContractDetailPage = () => {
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
        title: TRANSITION_LABEL[to],
        description: "Esta acción no se puede deshacer.",
        confirmText: "Confirmar",
        cancelText: "Volver",
      })
      if (!ok) return
    }
    try {
      await transition.mutateAsync({ to })
      toast.success("Contrato actualizado")
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo actualizar")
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
                Para {buyerName(contract)}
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
                  {TRANSITION_LABEL[to]}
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

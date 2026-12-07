import { Link, useParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Button, Container, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { SectionRow, TwoColumnPage, TwoColumnPageSkeleton } from "@mercurjs/dashboard-shared"
import { usePurchaseRequest, useWithdrawProposal } from "../../../hooks/api/purchase-requests"
import {
  ProposalsSection,
  RequestDetailsSection,
  RequestStatusBadge,
} from "../../../components/purchase-requests/request-sections"
import { formatNumber } from "../../../lib/forward-contracts"
import { requestBuyerName } from "../../../lib/purchase-requests"

const Breadcrumb = () => {
  const { t } = useTranslation()
  return <>{t("purchaseRequests.detail")}</>
}

export const handle = {
  breadcrumb: () => <Breadcrumb />,
}

const PurchaseRequestDetailPage = () => {
  const { t, i18n } = useTranslation()
  const { id = "" } = useParams()
  const { data, isLoading, isError, error } = usePurchaseRequest(id)
  const withdraw = useWithdrawProposal(id)
  const prompt = usePrompt()

  if (isError) throw error
  if (isLoading || !data) return <TwoColumnPageSkeleton mainSections={2} sidebarSections={1} />

  const request = data.purchase_request
  const hasPending = request.proposals.some((p) => p.status === "pending")
  const canPropose = request.status === "open" && request.remaining_quantity > 0 && !hasPending

  const onWithdraw = async (proposalId: string) => {
    const ok = await prompt({
      title: t("purchaseRequests.actions.withdraw"),
      description: t("purchaseRequests.actions.withdrawConfirm"),
      confirmText: t("forwardContracts.actions.confirm"),
      cancelText: t("forwardContracts.actions.back"),
    })
    if (!ok) return
    try {
      await withdraw.mutateAsync(proposalId)
      toast.success(t("purchaseRequests.actions.withdrawn"))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("forwardContracts.actions.updateError"))
    }
  }

  return (
    <TwoColumnPage data={request} hasOutlet>
        <TwoColumnPage.Main>
          <Container className="divide-y p-0">
            <div className="flex items-center justify-between gap-x-4 px-6 py-4">
              <div>
                <Heading>{request.title}</Heading>
                <Text size="small" className="text-ui-fg-subtle">
                  {t("purchaseRequests.fromBuyer", { buyer: requestBuyerName(request) })}
                </Text>
              </div>
              <div className="flex items-center gap-x-2">
                <RequestStatusBadge status={request.status} />
                {canPropose && (
                  <Button size="small" asChild data-testid="purchase-request-propose">
                    <Link to="propose">{t("purchaseRequests.actions.propose")}</Link>
                  </Button>
                )}
              </div>
            </div>
            {hasPending && (
              <div className="px-6 py-3">
                <Text size="small" className="text-ui-fg-subtle">
                  {t("purchaseRequests.pendingHint")}
                </Text>
              </div>
            )}
          </Container>
          <RequestDetailsSection request={request} />
          <ProposalsSection
            request={request}
            title={t("purchaseRequests.sections.myProposals")}
            emptyText={t("purchaseRequests.noMyProposals")}
            showSeller={false}
            onWithdraw={onWithdraw}
            withdrawing={withdraw.isPending}
          />
        </TwoColumnPage.Main>
        <TwoColumnPage.Sidebar>
          <Container className="divide-y p-0">
            <div className="px-6 py-4">
              <Heading level="h2">{t("purchaseRequests.sections.summary")}</Heading>
            </div>
            <SectionRow
              title={t("purchaseRequests.fields.quantity")}
              value={`${formatNumber(request.quantity, i18n.language)} ${request.unit}`}
            />
            <SectionRow
              title={t("purchaseRequests.fields.remaining")}
              value={`${formatNumber(request.remaining_quantity, i18n.language)} ${request.unit}`}
            />
            <SectionRow title={t("purchaseRequests.fields.proposalCount")} value={String(request.proposal_count)} />
          </Container>
        </TwoColumnPage.Sidebar>
    </TwoColumnPage>
  )
}

export default PurchaseRequestDetailPage

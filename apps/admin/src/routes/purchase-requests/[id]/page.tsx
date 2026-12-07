import { useParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Container, Heading, Text } from "@medusajs/ui"
import { SectionRow, TwoColumnPage, TwoColumnPageSkeleton } from "@mercurjs/dashboard-shared"
import { usePurchaseRequest } from "../../../hooks/api/purchase-requests"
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

// Vista de supervisión: el operador ve todas las propuestas de todos los cultivadores.
const PurchaseRequestDetailPage = () => {
  const { t, i18n } = useTranslation()
  const { id = "" } = useParams()
  const { data, isLoading, isError, error } = usePurchaseRequest(id)

  if (isError) throw error
  if (isLoading || !data) return <TwoColumnPageSkeleton mainSections={2} sidebarSections={1} />

  const request = data.purchase_request
  const qty = (n: number) => `${formatNumber(n, i18n.language)} ${request.unit}`

  return (
    <TwoColumnPage data={request} hasOutlet={false}>
      <TwoColumnPage.Main>
        <Container className="divide-y p-0">
          <div className="flex items-center justify-between gap-x-4 px-6 py-4">
            <div>
              <Heading>{request.title}</Heading>
              <Text size="small" className="text-ui-fg-subtle">
                {t("purchaseRequests.fromBuyer", { buyer: requestBuyerName(request) })}
              </Text>
            </div>
            <RequestStatusBadge status={request.status} />
          </div>
        </Container>
        <RequestDetailsSection request={request} />
        <ProposalsSection
          request={request}
          title={t("purchaseRequests.sections.proposals")}
          emptyText={t("purchaseRequests.noProposals")}
          showSeller
        />
      </TwoColumnPage.Main>
      <TwoColumnPage.Sidebar>
        <Container className="divide-y p-0">
          <div className="px-6 py-4">
            <Heading level="h2">{t("purchaseRequests.sections.summary")}</Heading>
          </div>
          <SectionRow title={t("purchaseRequests.fields.quantity")} value={qty(request.quantity)} />
          <SectionRow title={t("purchaseRequests.fields.remaining")} value={qty(request.remaining_quantity)} />
          <SectionRow title={t("purchaseRequests.fields.proposalCount")} value={String(request.proposal_count)} />
        </Container>
      </TwoColumnPage.Sidebar>
    </TwoColumnPage>
  )
}

export default PurchaseRequestDetailPage

import { useTranslation } from "react-i18next"
import { Button, Container, Heading, StatusBadge, Text } from "@medusajs/ui"
import { SectionRow } from "@mercurjs/dashboard-shared"
import { Link } from "react-router-dom"
import { formatDate, formatMoney, formatNumber } from "../../lib/forward-contracts"
import { ReputationBadge } from "../trust/trust-sections"
import {
  PROPOSAL_STATUS_COLOR,
  REQUEST_STATUS_COLOR,
  requestBuyerName,
  type ProposalStatus,
  type PurchaseRequest,
  type RequestProposal,
  type RequestStatus,
} from "../../lib/purchase-requests"

export const RequestStatusBadge = ({ status }: { status: RequestStatus }) => {
  const { t } = useTranslation()
  return (
    <StatusBadge color={REQUEST_STATUS_COLOR[status]} data-testid="purchase-request-status">
      {t(`purchaseRequests.status.${status}`)}
    </StatusBadge>
  )
}

export const ProposalStatusBadge = ({ status }: { status: ProposalStatus }) => {
  const { t } = useTranslation()
  return (
    <StatusBadge color={PROPOSAL_STATUS_COLOR[status]}>{t(`purchaseRequests.proposalStatus.${status}`)}</StatusBadge>
  )
}

export const RequestDetailsSection = ({ request }: { request: PurchaseRequest }) => {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const qty = (n: number) => `${formatNumber(n, lng)} ${request.unit}`
  return (
    <Container className="divide-y p-0" data-testid="purchase-request-details">
      <div className="px-6 py-4">
        <Heading level="h2">{t("purchaseRequests.sections.details")}</Heading>
      </div>
      <SectionRow title={t("purchaseRequests.fields.buyer")} value={requestBuyerName(request)} />
      {request.customer?.reputation && (
        <SectionRow
          title={t("trust.reputation.buyerHeading")}
          value={<ReputationBadge reputation={request.customer.reputation} />}
        />
      )}
      <SectionRow title={t("purchaseRequests.fields.product")} value={request.product?.title ?? "-"} />
      <SectionRow title={t("purchaseRequests.fields.quantity")} value={qty(request.quantity)} />
      <SectionRow title={t("purchaseRequests.fields.remaining")} value={qty(request.remaining_quantity)} />
      <SectionRow
        title={t("purchaseRequests.fields.targetPrice")}
        value={
          request.target_price_per_unit == null
            ? t("purchaseRequests.noTargetPrice")
            : formatMoney(request.target_price_per_unit, lng, request.currency_code)
        }
      />
      <SectionRow title={t("purchaseRequests.fields.minQuality")} value={request.min_quality || "-"} />
      <SectionRow
        title={t("purchaseRequests.fields.deliveryWindow")}
        value={t("forwardContracts.range", {
          from: formatDate(request.delivery_window_start, lng),
          to: formatDate(request.delivery_window_end, lng),
        })}
      />
      <SectionRow title={t("purchaseRequests.fields.deliveryLocation")} value={request.delivery_location} />
      <SectionRow title={t("purchaseRequests.fields.expiresAt")} value={formatDate(request.expires_at, lng)} />
      {request.description && (
        <SectionRow title={t("purchaseRequests.fields.description")} value={request.description} />
      )}
    </Container>
  )
}

const ProposalCard = ({
  proposal,
  request,
  showSeller,
  contractBasePath,
  onWithdraw,
  withdrawing,
}: {
  proposal: RequestProposal
  request: PurchaseRequest
  showSeller: boolean
  contractBasePath: string
  onWithdraw?: (id: string) => void
  withdrawing?: boolean
}) => {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  return (
    <div className="flex flex-col gap-y-2 px-6 py-4" data-testid="purchase-request-proposal">
      <div className="flex items-center justify-between gap-x-4">
        <Text size="small" weight="plus">
          {showSeller ? proposal.seller?.name ?? "-" : formatDate(proposal.created_at, lng)}
        </Text>
        <ProposalStatusBadge status={proposal.status} />
      </div>
      <div className="text-ui-fg-subtle grid grid-cols-2 gap-x-4 gap-y-1">
        <Text size="small">
          {t("purchaseRequests.fields.offered")}: {formatNumber(proposal.quantity, lng)} {request.unit}
        </Text>
        <Text size="small">
          {t("purchaseRequests.fields.pricePerUnit")}: {formatMoney(proposal.price_per_unit, lng, request.currency_code)}
        </Text>
        <Text size="small">
          {t("purchaseRequests.fields.total")}: {formatMoney(proposal.total_amount, lng, request.currency_code)}
        </Text>
        <Text size="small">
          {t("purchaseRequests.fields.advancePct")}: {proposal.advance_percentage}%
        </Text>
        <Text size="small" className="col-span-2">
          {t("purchaseRequests.fields.harvestWindow")}:{" "}
          {t("forwardContracts.range", {
            from: formatDate(proposal.harvest_window_start, lng),
            to: formatDate(proposal.harvest_window_end, lng),
          })}
        </Text>
        {proposal.notes && (
          <Text size="small" className="col-span-2">
            {proposal.notes}
          </Text>
        )}
      </div>
      <div className="flex justify-end gap-x-2">
        {proposal.forward_contract_id && (
          <Button size="small" variant="secondary" asChild>
            <Link to={`${contractBasePath}/${proposal.forward_contract_id}`}>{t("purchaseRequests.actions.viewContract")}</Link>
          </Button>
        )}
        {onWithdraw && proposal.status === "pending" && (
          <Button
            size="small"
            variant="secondary"
            isLoading={withdrawing}
            onClick={() => onWithdraw(proposal.id)}
            data-testid="purchase-request-withdraw"
          >
            {t("purchaseRequests.actions.withdraw")}
          </Button>
        )}
      </div>
    </div>
  )
}

export const ProposalsSection = ({
  request,
  title,
  emptyText,
  showSeller,
  contractBasePath = "/forward-contracts",
  onWithdraw,
  withdrawing,
}: {
  request: PurchaseRequest
  title: string
  emptyText: string
  showSeller: boolean
  contractBasePath?: string
  onWithdraw?: (id: string) => void
  withdrawing?: boolean
}) => (
  <Container className="divide-y p-0" data-testid="purchase-request-proposals">
    <div className="px-6 py-4">
      <Heading level="h2">{title}</Heading>
    </div>
    {request.proposals.length === 0 ? (
      <div className="px-6 py-4">
        <Text size="small" className="text-ui-fg-subtle">
          {emptyText}
        </Text>
      </div>
    ) : (
      request.proposals.map((p) => (
        <ProposalCard
          key={p.id}
          proposal={p}
          request={request}
          showSeller={showSeller}
          contractBasePath={contractBasePath}
          onWithdraw={onWithdraw}
          withdrawing={withdrawing}
        />
      ))
    )}
  </Container>
)

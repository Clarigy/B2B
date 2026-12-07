import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { TermsGate } from "../../components/trust/terms-gate"
import { Container, Heading, Text } from "@medusajs/ui"
import { MagnifyingGlass } from "@medusajs/icons"
import { createColumnHelper } from "@tanstack/react-table"
import type { RouteConfig } from "@mercurjs/dashboard-sdk"
import { _DataTable, SingleColumnPage, useDataTable } from "@mercurjs/dashboard-shared"
import { usePurchaseRequests } from "../../hooks/api/purchase-requests"
import { ProposalStatusBadge, RequestStatusBadge } from "../../components/purchase-requests/request-sections"
import { formatDate, formatMoney, formatNumber } from "../../lib/forward-contracts"
import { requestBuyerName, type PurchaseRequest } from "../../lib/purchase-requests"

export const config: RouteConfig = {
  label: "purchaseRequests.domain",
  translationNs: "translation",
  icon: MagnifyingGlass,
  rank: 4,
}

const Breadcrumb = () => {
  const { t } = useTranslation()
  return <>{t("purchaseRequests.domain")}</>
}

export const handle = {
  breadcrumb: () => <Breadcrumb />,
}

const PAGE_SIZE = 20
const columnHelper = createColumnHelper<PurchaseRequest>()

const Localized = ({ render }: { render: (lng: string) => string }) => {
  const { i18n } = useTranslation()
  return <>{render(i18n.language)}</>
}

const useColumns = () => {
  const { t } = useTranslation()
  return useMemo(
    () => [
      columnHelper.accessor("title", { header: t("purchaseRequests.columns.need") }),
      columnHelper.accessor((r) => requestBuyerName(r), { id: "buyer", header: t("purchaseRequests.columns.buyer") }),
      columnHelper.accessor("remaining_quantity", {
        header: t("purchaseRequests.columns.remaining"),
        cell: ({ row }) => (
          <Localized
            render={(l) =>
              `${formatNumber(row.original.remaining_quantity, l)} / ${formatNumber(row.original.quantity, l)} ${row.original.unit}`
            }
          />
        ),
      }),
      columnHelper.accessor("target_price_per_unit", {
        header: t("purchaseRequests.columns.targetPrice"),
        cell: ({ row }) => (
          <Localized render={(l) => formatMoney(row.original.target_price_per_unit, l, row.original.currency_code)} />
        ),
      }),
      columnHelper.accessor("delivery_window_end", {
        header: t("purchaseRequests.columns.deliverBy"),
        cell: ({ row }) => <Localized render={(l) => formatDate(row.original.delivery_window_end, l)} />,
      }),
      columnHelper.accessor("status", {
        header: t("purchaseRequests.columns.status"),
        cell: ({ getValue }) => <RequestStatusBadge status={getValue()} />,
      }),
      columnHelper.display({
        id: "mine",
        header: t("purchaseRequests.columns.myProposal"),
        cell: ({ row }) => {
          const last = row.original.proposals[row.original.proposals.length - 1]
          return last ? <ProposalStatusBadge status={last.status} /> : "-"
        },
      }),
    ],
    [t]
  )
}

const PurchaseRequestsPage = () => {
  const { t } = useTranslation()
  const { data, isLoading, isError, error } = usePurchaseRequests()
  const columns = useColumns()
  const requests = data?.purchase_requests ?? []
  const { table } = useDataTable({
    data: requests,
    columns,
    count: requests.length,
    pageSize: PAGE_SIZE,
    enablePagination: true,
    getRowId: (r) => r.id,
  })

  if (isError) throw error

  return (
    <SingleColumnPage hasOutlet>
      <TermsGate />
      <Container className="divide-y p-0">
        <div className="px-6 py-4">
          <Heading>{t("purchaseRequests.domain")}</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {t("purchaseRequests.vendorSubtitle")}
          </Text>
        </div>
        <_DataTable
          table={table}
          columns={columns}
          count={requests.length}
          pageSize={PAGE_SIZE}
          isLoading={isLoading}
          pagination
          navigateTo={(row) => `/purchase-requests/${row.id}`}
          noRecords={{ message: t("purchaseRequests.noRecordsVendor") }}
        />
      </Container>
    </SingleColumnPage>
  )
}

export default PurchaseRequestsPage

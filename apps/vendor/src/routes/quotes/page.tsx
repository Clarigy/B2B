import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { TermsGate } from "../../components/trust/terms-gate"
import { Container, Heading, Text } from "@medusajs/ui"
import { ChatBubbleLeftRight } from "@medusajs/icons"
import { createColumnHelper } from "@tanstack/react-table"
import type { RouteConfig } from "@mercurjs/dashboard-sdk"
import { _DataTable, SingleColumnPage, useDataTable } from "@mercurjs/dashboard-shared"
import { useQuotes } from "../../hooks/api/quotes"
import { QuoteStatusBadge } from "../../components/quotes/quote-sections"
import { formatDate, formatMoney } from "../../lib/forward-contracts"
import { quoteBuyerName, type Quote } from "../../lib/quotes"

export const config: RouteConfig = {
  label: "quotes.domain",
  translationNs: "translation",
  icon: ChatBubbleLeftRight,
  rank: 5,
}

const Breadcrumb = () => {
  const { t } = useTranslation()
  return <>{t("quotes.domain")}</>
}

export const handle = {
  breadcrumb: () => <Breadcrumb />,
}

const PAGE_SIZE = 20
const columnHelper = createColumnHelper<Quote>()

const Localized = ({ render }: { render: (lng: string) => string }) => {
  const { i18n } = useTranslation()
  return <>{render(i18n.language)}</>
}

export const useQuoteColumns = (party: "buyer" | "seller") => {
  const { t } = useTranslation()
  return useMemo(
    () => [
      party === "buyer"
        ? columnHelper.accessor((q) => quoteBuyerName(q), { id: "party", header: t("quotes.columns.buyer") })
        : columnHelper.accessor((q) => q.seller?.name ?? "-", { id: "party", header: t("quotes.columns.seller") }),
      columnHelper.accessor("item_count", { header: t("quotes.columns.items") }),
      columnHelper.accessor("total", {
        header: t("quotes.columns.total"),
        cell: ({ row }) => <Localized render={(l) => formatMoney(row.original.total, l, row.original.currency_code)} />,
      }),
      columnHelper.accessor("created_at", {
        header: t("quotes.columns.requested"),
        cell: ({ row }) => <Localized render={(l) => formatDate(row.original.created_at, l)} />,
      }),
      columnHelper.accessor("status", {
        header: t("quotes.columns.status"),
        cell: ({ getValue }) => <QuoteStatusBadge status={getValue()} />,
      }),
    ],
    [t, party]
  )
}

const QuotesPage = () => {
  const { t } = useTranslation()
  const { data, isLoading, isError, error } = useQuotes()
  const columns = useQuoteColumns("buyer")
  const quotes = data?.quotes ?? []
  const { table } = useDataTable({
    data: quotes,
    columns,
    count: quotes.length,
    pageSize: PAGE_SIZE,
    enablePagination: true,
    getRowId: (q) => q.id,
  })
  if (isError) throw error
  return (
    <SingleColumnPage hasOutlet>
      <TermsGate />
      <Container className="divide-y p-0">
        <div className="px-6 py-4">
          <Heading>{t("quotes.domain")}</Heading>
          <Text size="small" className="text-ui-fg-subtle">{t("quotes.vendorSubtitle")}</Text>
        </div>
        <_DataTable
          table={table}
          columns={columns}
          count={quotes.length}
          pageSize={PAGE_SIZE}
          isLoading={isLoading}
          pagination
          navigateTo={(row) => `/quotes/${row.id}`}
          noRecords={{ message: t("quotes.noRecordsVendor") }}
        />
      </Container>
    </SingleColumnPage>
  )
}

export default QuotesPage

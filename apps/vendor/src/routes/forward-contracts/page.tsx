import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { TermsGate } from "../../components/trust/terms-gate"
import { Link } from "react-router-dom"
import { Button, Container, Heading, Text } from "@medusajs/ui"
import { DocumentText } from "@medusajs/icons"
import { createColumnHelper } from "@tanstack/react-table"
import type { RouteConfig } from "@mercurjs/dashboard-sdk"
import { _DataTable, SingleColumnPage, useDataTable } from "@mercurjs/dashboard-shared"
import { useForwardContracts } from "../../hooks/api/forward-contracts"
import { ContractStatusBadge } from "../../components/forward-contracts/contract-status-badge"
import {
  buyerName,
  formatDate,
  formatMoney,
  formatNumber,
  type ForwardContract,
} from "../../lib/forward-contracts"

export const config: RouteConfig = {
  label: "forwardContracts.domain",
  translationNs: "translation",
  icon: DocumentText,
  rank: 3,
}

const Breadcrumb = () => {
  const { t } = useTranslation()
  return <>{t("forwardContracts.domain")}</>
}

export const handle = {
  breadcrumb: () => <Breadcrumb />,
}

const PAGE_SIZE = 20
const columnHelper = createColumnHelper<ForwardContract>()

// Lee el idioma al pintar la celda, para que números y fechas cambien al cambiar de idioma.
const Localized = ({ render }: { render: (lng: string) => string }) => {
  const { i18n } = useTranslation()
  return <>{render(i18n.language)}</>
}

const useColumns = () => {
  const { t } = useTranslation()
  return useMemo(
    () => [
      columnHelper.accessor((c) => c.product?.title ?? "-", { id: "product", header: t("forwardContracts.columns.product") }),
      columnHelper.accessor((c) => buyerName(c), { id: "buyer", header: t("forwardContracts.columns.buyer") }),
      columnHelper.accessor("quantity", {
        cell: ({ row }) => <Localized render={(l) => `${formatNumber(row.original.quantity, l)} ${row.original.unit}`} />,
        id: "quantity",
        header: t("forwardContracts.columns.quantity"),
      }),
      columnHelper.accessor("total_amount", {
        cell: ({ row }) => <Localized render={(l) => formatMoney(row.original.total_amount, l, row.original.currency_code)} />,
        id: "total",
        header: t("forwardContracts.columns.total"),
      }),
      columnHelper.accessor("harvest_window_end", {
        cell: ({ row }) => <Localized render={(l) => formatDate(row.original.harvest_window_end, l)} />,
        id: "harvest",
        header: t("forwardContracts.columns.harvestUntil"),
      }),
      columnHelper.accessor("status", {
        header: t("forwardContracts.columns.status"),
        cell: ({ getValue }) => <ContractStatusBadge status={getValue()} />,
      }),
    ],
    [t]
  )
}

const ForwardContractsPage = () => {
  const { t } = useTranslation()
  const { data, isLoading, isError, error } = useForwardContracts()
  const columns = useColumns()
  const contracts = data?.forward_contracts ?? []
  const { table } = useDataTable({
    data: contracts,
    columns,
    count: contracts.length,
    pageSize: PAGE_SIZE,
    enablePagination: true,
    getRowId: (c) => c.id,
  })

  if (isError) throw error

  return (
    <SingleColumnPage hasOutlet>
      <TermsGate />
      <Container className="divide-y p-0">
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <Heading>{t("forwardContracts.domain")}</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              {t("forwardContracts.vendorSubtitle")}
            </Text>
          </div>
          <Button size="small" variant="secondary" asChild data-testid="forward-contracts-create-button">
            <Link to="create">{t("forwardContracts.newContract")}</Link>
          </Button>
        </div>
        <_DataTable
          table={table}
          columns={columns}
          count={contracts.length}
          pageSize={PAGE_SIZE}
          isLoading={isLoading}
          pagination
          navigateTo={(row) => `/forward-contracts/${row.id}`}
          noRecords={{ message: t("forwardContracts.noRecordsVendor") }}
        />
      </Container>
    </SingleColumnPage>
  )
}

export default ForwardContractsPage

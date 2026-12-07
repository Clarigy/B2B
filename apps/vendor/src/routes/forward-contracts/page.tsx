import { useMemo } from "react"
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
  label: "Contratos a futuro",
  icon: DocumentText,
  rank: 3,
}

export const handle = {
  breadcrumb: () => "Contratos a futuro",
}

const PAGE_SIZE = 20
const columnHelper = createColumnHelper<ForwardContract>()

const useColumns = () =>
  useMemo(
    () => [
      columnHelper.accessor((c) => c.product?.title ?? "-", { id: "product", header: "Producto" }),
      columnHelper.accessor((c) => buyerName(c), { id: "buyer", header: "Comprador" }),
      columnHelper.accessor((c) => `${formatNumber(c.quantity)} ${c.unit}`, { id: "quantity", header: "Cantidad" }),
      columnHelper.accessor((c) => formatMoney(c.total_amount, c.currency_code), { id: "total", header: "Valor pactado" }),
      columnHelper.accessor((c) => formatDate(c.harvest_window_end), { id: "harvest", header: "Cosecha hasta" }),
      columnHelper.accessor("status", {
        header: "Estado",
        cell: ({ getValue }) => <ContractStatusBadge status={getValue()} />,
      }),
    ],
    []
  )

const ForwardContractsPage = () => {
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
      <Container className="divide-y p-0">
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <Heading>Contratos a futuro</Heading>
            <Text size="small" className="text-ui-fg-subtle">
              Cosechas vendidas por adelantado, con precio y fecha de entrega pactados.
            </Text>
          </div>
          <Button size="small" variant="secondary" asChild data-testid="forward-contracts-create-button">
            <Link to="create">Nuevo contrato</Link>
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
          noRecords={{ message: "Aún no hay contratos. Crea el primero con Nuevo contrato." }}
        />
      </Container>
    </SingleColumnPage>
  )
}

export default ForwardContractsPage

import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { Container, Heading, StatusBadge, Text } from "@medusajs/ui"
import { ExclamationCircle } from "@medusajs/icons"
import { createColumnHelper } from "@tanstack/react-table"
import type { RouteConfig } from "@mercurjs/dashboard-sdk"
import { _DataTable, SingleColumnPage, useDataTable } from "@mercurjs/dashboard-shared"
import { useContactViolations, type ViolationActor } from "../../hooks/api/trust"
import { formatDateTime } from "../../lib/forward-contracts"

export const config: RouteConfig = {
  label: "trust.violations.domain",
  translationNs: "translation",
  icon: ExclamationCircle,
  rank: 6,
}

const Breadcrumb = () => {
  const { t } = useTranslation()
  return <>{t("trust.violations.domain")}</>
}

export const handle = {
  breadcrumb: () => <Breadcrumb />,
}

const PAGE_SIZE = 20
const columnHelper = createColumnHelper<ViolationActor>()

const Localized = ({ render }: { render: (lng: string) => string }) => {
  const { i18n } = useTranslation()
  return <>{render(i18n.language)}</>
}

const useColumns = () => {
  const { t } = useTranslation()
  return useMemo(
    () => [
      columnHelper.accessor("name", { header: t("trust.violations.account") }),
      columnHelper.accessor((a) => t(`trust.violations.${a.actor_type}`), { id: "type", header: t("trust.violations.type") }),
      columnHelper.accessor("recent", { header: t("trust.violations.recent") }),
      columnHelper.accessor("total", { header: t("trust.violations.total") }),
      columnHelper.accessor((a) => a.kinds.map((k) => t(`trust.violations.kindNames.${k}`)).join(", "), {
        id: "kinds",
        header: t("trust.violations.kinds"),
      }),
      columnHelper.accessor("last_at", {
        header: t("trust.violations.last"),
        cell: ({ getValue }) => <Localized render={(l) => formatDateTime(getValue(), l)} />,
      }),
      columnHelper.accessor("alert", {
        header: t("trust.violations.alert"),
        cell: ({ getValue }) => (
          <StatusBadge color={getValue() ? "red" : "grey"}>
            {getValue() ? t("trust.violations.inReview") : t("trust.violations.ok")}
          </StatusBadge>
        ),
      }),
    ],
    [t]
  )
}

const ContactViolationsPage = () => {
  const { t, i18n } = useTranslation()
  const { data, isLoading, isError, error } = useContactViolations()
  const columns = useColumns()
  const actors = data?.actors ?? []
  const { table } = useDataTable({
    data: actors,
    columns,
    count: actors.length,
    pageSize: PAGE_SIZE,
    enablePagination: true,
    getRowId: (a) => `${a.actor_type}:${a.actor_id}`,
  })

  if (isError) throw error

  return (
    <SingleColumnPage>
      <Container className="divide-y p-0">
        <div className="px-6 py-4">
          <Heading>{t("trust.violations.domain")}</Heading>
          <Text size="small" className="text-ui-fg-subtle">
            {t("trust.violations.subtitle", {
              threshold: data?.alert_threshold ?? 3,
              days: data?.alert_window_days ?? 30,
            })}
          </Text>
        </div>
        <_DataTable
          table={table}
          columns={columns}
          count={actors.length}
          pageSize={PAGE_SIZE}
          isLoading={isLoading}
          pagination
          noRecords={{ message: t("trust.violations.none") }}
        />
      </Container>
      {(data?.violations?.length ?? 0) > 0 && (
        <Container className="divide-y p-0" data-testid="violations-evidence">
          <div className="px-6 py-4">
            <Heading level="h2">{t("trust.violations.evidence")}</Heading>
          </div>
          {data!.violations.slice(0, 20).map((v) => {
            const who = actors.find((a) => a.actor_id === v.actor_id)?.name ?? v.actor_id
            return (
              <div key={v.id} className="flex flex-col gap-y-1 px-6 py-3">
                <div className="flex items-center justify-between gap-x-2">
                  <Text size="small" weight="plus" leading="compact">
                    {who} · {v.kinds.map((k) => t(`trust.violations.kindNames.${k}`)).join(", ")}
                  </Text>
                  <Text size="xsmall" className="text-ui-fg-subtle">
                    {formatDateTime(v.created_at, i18n.language)}
                  </Text>
                </div>
                <Text size="small" className="text-ui-fg-subtle">
                  {t("trust.violations.original")}: {v.original_text}
                </Text>
              </div>
            )
          })}
        </Container>
      )}
    </SingleColumnPage>
  )
}

export default ContactViolationsPage

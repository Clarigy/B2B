import { StatusBadge } from "@medusajs/ui"
import { useTranslation } from "react-i18next"
import { STATUS_COLOR, type ContractStatus } from "../../lib/forward-contracts"

export const ContractStatusBadge = ({ status }: { status: ContractStatus }) => {
  const { t } = useTranslation()
  return (
    <StatusBadge color={STATUS_COLOR[status]} data-testid="forward-contract-status">
      {t(`forwardContracts.status.${status}`)}
    </StatusBadge>
  )
}

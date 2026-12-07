import { StatusBadge } from "@medusajs/ui"
import { STATUS, type ContractStatus } from "../../lib/forward-contracts"

export const ContractStatusBadge = ({ status }: { status: ContractStatus }) => (
  <StatusBadge color={STATUS[status].color} data-testid="forward-contract-status">
    {STATUS[status].label}
  </StatusBadge>
)

import { model } from "@medusajs/framework/utils"
import ForwardContract from "./forward-contract"

// Bitácora inmutable de cada cambio de estado del contrato (auditoría).
const ContractEvent = model.define("forward_contract_event", {
  id: model.id({ prefix: "fwdevt" }).primaryKey(),
  from_status: model.text().nullable(),
  to_status: model.text(),
  actor: model.text().nullable(),
  note: model.text().nullable(),
  data: model.json().nullable(),
  contract: model.belongsTo(() => ForwardContract, { mappedBy: "events" }),
})

export default ContractEvent

import type { VendorRequest } from "../../../../../types/seller-context"
import { MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { addForwardContractNoteWorkflow } from "../../../../../workflows/forward-contract"
import { assertFound } from "../../../../utils/forward-contracts"
import type { ForwardContractNoteType } from "../../validators"

export const POST = async (
  req: VendorRequest<ForwardContractNoteType>,
  res: MedusaResponse<{ event: any }>
) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data: [owned] } = await query.graph({
    entity: "forward_contract",
    fields: ["id"],
    filters: { id: req.params.id, seller_id: req.seller_context!.seller_id },
  })
  assertFound(owned, req.params.id)
  const { result } = await addForwardContractNoteWorkflow(req.scope).run({
    input: { id: req.params.id, note: req.validatedBody.note, actor: req.auth_context.actor_id },
  })
  res.status(201).json({ event: result })
}

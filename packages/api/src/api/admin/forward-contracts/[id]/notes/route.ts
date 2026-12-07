import { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { addForwardContractNoteWorkflow } from "../../../../../workflows/forward-contract"
import type { ForwardContractNoteType } from "../../../../vendor/forward-contracts/validators"

export const POST = async (
  req: AuthenticatedMedusaRequest<ForwardContractNoteType>,
  res: MedusaResponse<{ event: any }>
) => {
  const { result } = await addForwardContractNoteWorkflow(req.scope).run({
    input: { id: req.params.id, note: req.validatedBody.note, actor: req.auth_context.actor_id },
  })
  res.status(201).json({ event: result })
}

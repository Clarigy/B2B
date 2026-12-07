import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Button, Container, Heading, Text, toast } from "@medusajs/ui"
import { useAcceptTerms, useTerms } from "../../hooks/api/trust"

/**
 * Aviso para aceptar los términos de uso (con la cláusula de no elusión).
 * Sin aceptarlos, el servidor rechaza propuestas, contratos y envío de cotizaciones.
 */
export const TermsGate = () => {
  const { t } = useTranslation()
  const { data } = useTerms()
  const accept = useAcceptTerms()
  const [open, setOpen] = useState(false)
  const terms = data?.terms
  if (!terms || terms.accepted) return null

  const submit = async () => {
    try {
      await accept.mutateAsync()
      toast.success(t("trust.terms.accepted"))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("trust.terms.error"))
    }
  }

  return (
    <Container className="divide-y p-0" data-testid="terms-gate">
      <div className="flex flex-col gap-y-1 px-6 py-4">
        <Heading level="h2">{t("trust.terms.heading")}</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          {t("trust.terms.description")}
        </Text>
      </div>
      {open && (
        <div className="flex max-h-96 flex-col gap-y-3 overflow-y-auto px-6 py-4">
          {terms.sections.map((s) => (
            <div key={s.id} className="flex flex-col gap-y-1">
              <Text size="small" weight="plus">
                {s.title}
              </Text>
              <Text size="small" className="text-ui-fg-subtle">
                {s.body}
              </Text>
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center justify-between gap-x-2 px-6 py-4">
        <Text size="xsmall" className="text-ui-fg-subtle">
          {t("trust.terms.version", { version: terms.version })}
        </Text>
        <div className="flex gap-x-2">
          <Button size="small" variant="secondary" onClick={() => setOpen((o) => !o)} data-testid="terms-read">
            {open ? t("trust.terms.hide") : t("trust.terms.read")}
          </Button>
          <Button size="small" onClick={submit} isLoading={accept.isPending} data-testid="terms-accept">
            {t("trust.terms.accept")}
          </Button>
        </div>
      </div>
    </Container>
  )
}

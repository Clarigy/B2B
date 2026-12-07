import { useParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Button, Container, Heading, Text, toast, usePrompt } from "@medusajs/ui"
import { TwoColumnPage, TwoColumnPageSkeleton } from "@mercurjs/dashboard-shared"
import { useQuote, useQuoteDecision, useQuoteMessage, useUpdateQuoteItem } from "../../../hooks/api/quotes"
import { QuoteItemsSection, QuoteMessagesSection, QuoteStatusBadge } from "../../../components/quotes/quote-sections"
import { quoteBuyerName } from "../../../lib/quotes"

const Breadcrumb = () => {
  const { t } = useTranslation()
  return <>{t("quotes.detail")}</>
}

export const handle = {
  breadcrumb: () => <Breadcrumb />,
}

const QuoteDetailPage = () => {
  const { t } = useTranslation()
  const { id = "" } = useParams()
  const { data, isLoading, isError, error } = useQuote(id)
  const updateItem = useUpdateQuoteItem(id)
  const decision = useQuoteDecision(id)
  const message = useQuoteMessage(id)
  const prompt = usePrompt()

  if (isError) throw error
  if (isLoading || !data) return <TwoColumnPageSkeleton mainSections={2} sidebarSections={1} />

  const quote = data.quote
  const editable = quote.status === "pending_merchant"

  const decide = async (action: "send" | "reject") => {
    const ok = await prompt({
      title: t(`quotes.actions.${action}`),
      description: t(`quotes.actions.${action}Confirm`),
      confirmText: t("forwardContracts.actions.confirm"),
      cancelText: t("forwardContracts.actions.back"),
    })
    if (!ok) return
    try {
      await decision.mutateAsync(action)
      toast.success(t(`quotes.actions.${action}Done`))
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("forwardContracts.actions.updateError"))
    }
  }

  return (
    <TwoColumnPage data={quote} hasOutlet={false}>
      <TwoColumnPage.Main>
        <Container className="divide-y p-0">
          <div className="flex items-center justify-between gap-x-4 px-6 py-4">
            <div>
              <Heading>{t("quotes.forBuyer", { buyer: quoteBuyerName(quote) })}</Heading>
              <Text size="small" className="text-ui-fg-subtle">{t(`quotes.statusHint.${quote.status}`)}</Text>
            </div>
            <QuoteStatusBadge status={quote.status} />
          </div>
          {editable && (
            <div className="flex justify-end gap-x-2 px-6 py-4">
              <Button size="small" variant="danger" onClick={() => decide("reject")} isLoading={decision.isPending && decision.variables === "reject"} data-testid="quote-reject">
                {t("quotes.actions.reject")}
              </Button>
              <Button size="small" onClick={() => decide("send")} isLoading={decision.isPending && decision.variables === "send"} data-testid="quote-send">
                {t("quotes.actions.send")}
              </Button>
            </div>
          )}
        </Container>
        <QuoteItemsSection quote={quote} editable={editable} onSave={(p) => updateItem.mutateAsync(p)} />
      </TwoColumnPage.Main>
      <TwoColumnPage.Sidebar>
        <QuoteMessagesSection quote={quote} onSend={(text) => message.mutateAsync(text)} sending={message.isPending} />
      </TwoColumnPage.Sidebar>
    </TwoColumnPage>
  )
}

export default QuoteDetailPage

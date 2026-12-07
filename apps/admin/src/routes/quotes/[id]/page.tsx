import { useParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
import { Container, Heading, Text } from "@medusajs/ui"
import { TwoColumnPage, TwoColumnPageSkeleton } from "@mercurjs/dashboard-shared"
import { useQuote } from "../../../hooks/api/quotes"
import { QuoteItemsSection, QuoteMessagesSection, QuoteStatusBadge } from "../../../components/quotes/quote-sections"
import { quoteBuyerName } from "../../../lib/quotes"

const Breadcrumb = () => {
  const { t } = useTranslation()
  return <>{t("quotes.detail")}</>
}

export const handle = {
  breadcrumb: () => <Breadcrumb />,
}

// Supervisión: el operador ve la cotización y la conversación, sin editarlas.
const QuoteDetailPage = () => {
  const { t } = useTranslation()
  const { id = "" } = useParams()
  const { data, isLoading, isError, error } = useQuote(id)
  if (isError) throw error
  if (isLoading || !data) return <TwoColumnPageSkeleton mainSections={2} sidebarSections={1} />
  const quote = data.quote
  return (
    <TwoColumnPage data={quote} hasOutlet={false}>
      <TwoColumnPage.Main>
        <Container className="divide-y p-0">
          <div className="flex items-center justify-between gap-x-4 px-6 py-4">
            <div>
              <Heading>{t("quotes.detail")}</Heading>
              <Text size="small" className="text-ui-fg-subtle">
                {t("quotes.between", { buyer: quoteBuyerName(quote), seller: quote.seller?.name ?? "-" })}
              </Text>
            </div>
            <QuoteStatusBadge status={quote.status} />
          </div>
        </Container>
        <QuoteItemsSection quote={quote} editable={false} />
      </TwoColumnPage.Main>
      <TwoColumnPage.Sidebar>
        <QuoteMessagesSection quote={quote} />
      </TwoColumnPage.Sidebar>
    </TwoColumnPage>
  )
}

export default QuoteDetailPage

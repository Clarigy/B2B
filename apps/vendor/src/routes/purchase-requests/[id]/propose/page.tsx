import { useMemo } from "react"
import { useForm } from "react-hook-form"
import { useParams } from "react-router-dom"
import { useTranslation } from "react-i18next"
type TFunction = ReturnType<typeof useTranslation>["t"]
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button, Heading, Input, Select, Text, Textarea, toast } from "@medusajs/ui"
import { Form, KeyboundForm, RouteFocusModal, useRouteModal } from "@mercurjs/dashboard-shared"
import { useCreateProposal, usePurchaseRequest } from "../../../../hooks/api/purchase-requests"
import { useSellerProducts } from "../../../../hooks/api/forward-contracts"
import { formatMoney, formatNumber } from "../../../../lib/forward-contracts"
import type { PurchaseRequest } from "../../../../lib/purchase-requests"

const Breadcrumb = () => {
  const { t } = useTranslation()
  return <>{t("purchaseRequests.actions.propose")}</>
}

export const handle = {
  breadcrumb: () => <Breadcrumb />,
}

const buildSchema = (t: TFunction, remaining: number) => {
  const required = t("forwardContracts.create.required")
  const positive = t("forwardContracts.create.positive")
  return z
    .object({
      product_id: z.string().min(1, t("forwardContracts.create.chooseProduct")),
      quantity: z.coerce
        .number()
        .positive(positive)
        .max(remaining, t("purchaseRequests.propose.maxRemaining", { remaining })),
      price_per_unit: z.coerce.number().positive(positive),
      advance_percentage: z.coerce.number().min(0).max(100),
      harvest_window_start: z.string().min(1, required),
      harvest_window_end: z.string().min(1, required),
      notes: z.string().optional(),
    })
    .refine((v) => v.harvest_window_end >= v.harvest_window_start, {
      path: ["harvest_window_end"],
      message: t("forwardContracts.create.endAfterStart"),
    })
}

type Schema = ReturnType<typeof buildSchema>
type FormInput = z.input<Schema>
type FormValues = z.output<Schema>

const day = (d: string) => d.slice(0, 10)

const ProposeForm = ({ request }: { request: PurchaseRequest }) => {
  const { t, i18n } = useTranslation()
  const lng = i18n.language
  const schema = useMemo(() => buildSchema(t, request.remaining_quantity), [t, request.remaining_quantity])
  const { handleSuccess } = useRouteModal()
  const { data: products } = useSellerProducts()
  const create = useCreateProposal(request.id)
  const own = products?.products ?? []

  const form = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      product_id: own.some((p) => p.id === request.product?.id) ? request.product!.id : "",
      quantity: request.remaining_quantity,
      price_per_unit: request.target_price_per_unit ?? "",
      advance_percentage: 30,
      harvest_window_start: day(request.delivery_window_start),
      harvest_window_end: day(request.delivery_window_end),
      notes: "",
    },
  })

  const [q, p] = form.watch(["quantity", "price_per_unit"])
  const total = Number(q) * Number(p)

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await create.mutateAsync({ ...values, notes: values.notes || undefined })
      toast.success(t("purchaseRequests.propose.sent"))
      handleSuccess(`/purchase-requests/${request.id}`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("forwardContracts.create.error"))
    }
  })

  const text = (name: keyof FormInput, label: string, props: Record<string, string> = {}) => (
    <Form.Field
      control={form.control}
      name={name}
      render={({ field }) => (
        <Form.Item>
          <Form.Label>{label}</Form.Label>
          <Form.Control>
            <Input {...field} value={String(field.value ?? "")} {...props} data-testid={`proposal-${name}`} />
          </Form.Control>
          <Form.ErrorMessage />
        </Form.Item>
      )}
    />
  )

  return (
    <RouteFocusModal.Form form={form}>
      <KeyboundForm onSubmit={onSubmit} className="flex h-full flex-col overflow-hidden">
        <RouteFocusModal.Header />
        <RouteFocusModal.Body className="flex flex-1 flex-col items-center overflow-y-auto p-16">
          <div className="flex w-full max-w-[720px] flex-col gap-y-8">
            <div>
              <Heading>{t("purchaseRequests.propose.heading")}</Heading>
              <Text size="small" className="text-ui-fg-subtle">
                {t("purchaseRequests.propose.description", {
                  title: request.title,
                  remaining: `${formatNumber(request.remaining_quantity, lng)} ${request.unit}`,
                })}
              </Text>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Form.Field
                control={form.control}
                name="product_id"
                render={({ field: { onChange, ref, ...field } }) => (
                  <Form.Item className="md:col-span-2">
                    <Form.Label>{t("forwardContracts.fields.product")}</Form.Label>
                    <Form.Control>
                      <Select {...field} value={String(field.value)} onValueChange={onChange}>
                        <Select.Trigger ref={ref} data-testid="proposal-product_id">
                          <Select.Value placeholder={t("forwardContracts.create.chooseProduct")} />
                        </Select.Trigger>
                        <Select.Content>
                          {own.map((p) => (
                            <Select.Item key={p.id} value={p.id}>
                              {p.title}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    </Form.Control>
                    <Form.ErrorMessage />
                  </Form.Item>
                )}
              />
              {text("quantity", t("purchaseRequests.propose.quantity", { unit: request.unit }), { type: "number", min: "0" })}
              {text("price_per_unit", t("forwardContracts.fields.pricePerUnitCop"), { type: "number", min: "0" })}
              {text("harvest_window_start", t("forwardContracts.fields.harvestFrom"), { type: "date" })}
              {text("harvest_window_end", t("forwardContracts.fields.harvestTo"), { type: "date" })}
              {text("advance_percentage", t("forwardContracts.fields.advancePct"), { type: "number", min: "0", max: "100" })}
              <Form.Field
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <Form.Item className="md:col-span-2">
                    <Form.Label optional>{t("purchaseRequests.propose.notes")}</Form.Label>
                    <Form.Control>
                      <Textarea {...field} placeholder={t("purchaseRequests.propose.notesPlaceholder")} />
                    </Form.Control>
                  </Form.Item>
                )}
              />
            </div>
            <div className="bg-ui-bg-subtle flex items-center justify-between rounded-lg px-4 py-3">
              <Text size="small" className="text-ui-fg-subtle">
                {request.target_price_per_unit != null &&
                  t("purchaseRequests.propose.target", {
                    value: formatMoney(request.target_price_per_unit, lng, request.currency_code),
                  })}
              </Text>
              <Text size="small" weight="plus">
                {t("forwardContracts.create.agreedValue", {
                  value: formatMoney(Number.isFinite(total) ? total : 0, lng, request.currency_code),
                })}
              </Text>
            </div>
          </div>
        </RouteFocusModal.Body>
        <RouteFocusModal.Footer>
          <div className="flex items-center justify-end gap-x-2">
            <RouteFocusModal.Close asChild>
              <Button size="small" variant="secondary">
                {t("forwardContracts.create.cancel")}
              </Button>
            </RouteFocusModal.Close>
            <Button size="small" type="submit" isLoading={create.isPending} data-testid="proposal-submit">
              {t("purchaseRequests.propose.submit")}
            </Button>
          </div>
        </RouteFocusModal.Footer>
      </KeyboundForm>
    </RouteFocusModal.Form>
  )
}

const ProposePage = () => {
  const { t } = useTranslation()
  const { id = "" } = useParams()
  const { data } = usePurchaseRequest(id)
  const { data: products } = useSellerProducts()
  return (
    <RouteFocusModal prev={`/purchase-requests/${id}`}>
      <RouteFocusModal.Title asChild>
        <span className="sr-only">{t("purchaseRequests.propose.heading")}</span>
      </RouteFocusModal.Title>
      {data && products && <ProposeForm request={data.purchase_request} />}
    </RouteFocusModal>
  )
}

export default ProposePage

import { useMemo } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
type TFunction = ReturnType<typeof useTranslation>["t"]
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button, Heading, Input, Select, Text, toast } from "@medusajs/ui"
import { Form, KeyboundForm, RouteFocusModal, useRouteModal } from "@mercurjs/dashboard-shared"
import {
  useCreateForwardContract,
  useForwardContractBuyers,
  useSellerProducts,
} from "../../../hooks/api/forward-contracts"
import { formatMoney } from "../../../lib/forward-contracts"

const Breadcrumb = () => {
  const { t } = useTranslation()
  return <>{t("forwardContracts.newContract")}</>
}

export const handle = {
  breadcrumb: () => <Breadcrumb />,
}

const buildSchema = (t: TFunction) => {
  const required = t("forwardContracts.create.required")
  const positive = t("forwardContracts.create.positive")
  return z
    .object({
      product_id: z.string().min(1, t("forwardContracts.create.chooseProduct")),
      customer_id: z.string().min(1, t("forwardContracts.create.chooseBuyer")),
      quantity: z.coerce.number().positive(positive),
      unit: z.string().min(1, required),
      price_per_unit: z.coerce.number().positive(positive),
      advance_percentage: z.coerce.number().min(0).max(100),
      min_quality: z.string().optional(),
      harvest_window_start: z.string().min(1, required),
      harvest_window_end: z.string().min(1, required),
      delivery_location: z.string().min(1, required),
    })
    .refine((v) => v.harvest_window_end >= v.harvest_window_start, {
      path: ["harvest_window_end"],
      message: t("forwardContracts.create.endAfterStart"),
    })
}

type Schema = ReturnType<typeof buildSchema>
type FormInput = z.input<Schema>
type FormValues = z.output<Schema>

const CreateForwardContractForm = () => {
  const { t, i18n } = useTranslation()
  const schema = useMemo(() => buildSchema(t), [t])
  const { handleSuccess } = useRouteModal()
  const { data: buyers } = useForwardContractBuyers()
  const { data: products } = useSellerProducts()
  const create = useCreateForwardContract()

  const form = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      product_id: "",
      customer_id: "",
      quantity: "",
      unit: "kg",
      price_per_unit: "",
      advance_percentage: 30,
      min_quality: "",
      harvest_window_start: "",
      harvest_window_end: "",
      delivery_location: "",
    },
  })

  const [q, p, a] = form.watch(["quantity", "price_per_unit", "advance_percentage"])
  const total = Number(q) * Number(p)
  const advance = Math.round((total * Number(a)) / 100)

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const res = await create.mutateAsync({ ...values, currency_code: "cop", min_quality: values.min_quality || undefined })
      toast.success(t("forwardContracts.create.created"))
      handleSuccess(`/forward-contracts/${(res as { forward_contract: { id: string } }).forward_contract.id}`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("forwardContracts.create.error"))
    }
  })

  const text = (name: keyof FormInput, label: string, props: Record<string, string> = {}, optional = false) => (
    <Form.Field
      control={form.control}
      name={name}
      render={({ field }) => (
        <Form.Item>
          <Form.Label optional={optional}>{label}</Form.Label>
          <Form.Control>
            <Input {...field} value={String(field.value ?? "")} {...props} data-testid={`forward-contract-${name}`} />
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
              <Heading>{t("forwardContracts.create.heading")}</Heading>
              <Text size="small" className="text-ui-fg-subtle">
                {t("forwardContracts.create.description")}
              </Text>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Form.Field
                control={form.control}
                name="product_id"
                render={({ field: { onChange, ref, ...field } }) => (
                  <Form.Item>
                    <Form.Label>{t("forwardContracts.fields.product")}</Form.Label>
                    <Form.Control>
                      <Select {...field} value={String(field.value)} onValueChange={onChange}>
                        <Select.Trigger ref={ref} data-testid="forward-contract-product_id">
                          <Select.Value placeholder={t("forwardContracts.create.chooseProduct")} />
                        </Select.Trigger>
                        <Select.Content>
                          {(products?.products ?? []).map((p) => (
                            <Select.Item key={p.id} value={p.id}>
                              {p.title}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    </Form.Control>
                    <Form.Hint>{t("trust.buyerHint")}</Form.Hint>
                    <Form.ErrorMessage />
                  </Form.Item>
                )}
              />
              <Form.Field
                control={form.control}
                name="customer_id"
                render={({ field: { onChange, ref, ...field } }) => (
                  <Form.Item>
                    <Form.Label>{t("forwardContracts.fields.buyer")}</Form.Label>
                    <Form.Control>
                      <Select {...field} value={String(field.value)} onValueChange={onChange}>
                        <Select.Trigger ref={ref} data-testid="forward-contract-customer_id">
                          <Select.Value placeholder={t("forwardContracts.create.chooseBuyer")} />
                        </Select.Trigger>
                        <Select.Content>
                          {(buyers?.buyers ?? []).map((b) => (
                            <Select.Item key={b.customer_id} value={b.customer_id}>
                              {t("trust.buyerOption", {
                                alias: b.alias,
                                level: t(`trust.reputation.levels.${b.reputation.level}`),
                                rate: b.commission.rate,
                              })}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    </Form.Control>
                    <Form.ErrorMessage />
                  </Form.Item>
                )}
              />
              {text("quantity", t("forwardContracts.fields.quantity"), { type: "number", min: "0" })}
              {text("unit", t("forwardContracts.fields.unit"), { placeholder: t("forwardContracts.create.unitPlaceholder") })}
              {text("price_per_unit", t("forwardContracts.fields.pricePerUnitCop"), { type: "number", min: "0" })}
              {text("advance_percentage", t("forwardContracts.fields.advancePct"), { type: "number", min: "0", max: "100" })}
              {text("harvest_window_start", t("forwardContracts.fields.harvestFrom"), { type: "date" })}
              {text("harvest_window_end", t("forwardContracts.fields.harvestTo"), { type: "date" })}
              {text("delivery_location", t("forwardContracts.fields.deliveryLocation"), { placeholder: t("forwardContracts.create.locationPlaceholder") })}
              {text("min_quality", t("forwardContracts.fields.minQuality"), { placeholder: t("forwardContracts.create.qualityPlaceholder") }, true)}
            </div>
            <div className="bg-ui-bg-subtle flex items-center justify-between rounded-lg px-4 py-3">
              <Text size="small" className="text-ui-fg-subtle">
                {t("forwardContracts.create.agreedValue", { value: formatMoney(Number.isFinite(total) ? total : 0, i18n.language) })}
              </Text>
              <Text size="small" weight="plus">
                {t("forwardContracts.create.advanceValue", { value: formatMoney(Number.isFinite(advance) ? advance : 0, i18n.language) })}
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
            <Button size="small" type="submit" isLoading={create.isPending} data-testid="forward-contract-submit">
              {t("forwardContracts.create.submit")}
            </Button>
          </div>
        </RouteFocusModal.Footer>
      </KeyboundForm>
    </RouteFocusModal.Form>
  )
}

const CreateForwardContractPage = () => {
  const { t } = useTranslation()
  return (
    <RouteFocusModal>
      <RouteFocusModal.Title asChild>
        <span className="sr-only">{t("forwardContracts.create.heading")}</span>
      </RouteFocusModal.Title>
      <CreateForwardContractForm />
    </RouteFocusModal>
  )
}

export default CreateForwardContractPage

import { useForm } from "react-hook-form"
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

export const handle = {
  breadcrumb: () => "Nuevo contrato",
}

const Schema = z
  .object({
    product_id: z.string().min(1, "Elige un producto"),
    customer_id: z.string().min(1, "Elige un comprador"),
    quantity: z.coerce.number().positive("Debe ser mayor que cero"),
    unit: z.string().min(1, "Indica la unidad"),
    price_per_unit: z.coerce.number().positive("Debe ser mayor que cero"),
    advance_percentage: z.coerce.number().min(0).max(100),
    min_quality: z.string().optional(),
    harvest_window_start: z.string().min(1, "Indica la fecha"),
    harvest_window_end: z.string().min(1, "Indica la fecha"),
    delivery_location: z.string().min(1, "Indica el lugar"),
  })
  .refine((v) => v.harvest_window_end >= v.harvest_window_start, {
    path: ["harvest_window_end"],
    message: "Debe ser posterior al inicio",
  })

type FormInput = z.input<typeof Schema>
type FormValues = z.output<typeof Schema>

const CreateForwardContractForm = () => {
  const { handleSuccess } = useRouteModal()
  const { data: buyers } = useForwardContractBuyers()
  const { data: products } = useSellerProducts()
  const create = useCreateForwardContract()

  const form = useForm<FormInput, unknown, FormValues>({
    resolver: zodResolver(Schema),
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
      toast.success("Contrato propuesto")
      handleSuccess(`/forward-contracts/${(res as { forward_contract: { id: string } }).forward_contract.id}`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "No se pudo crear el contrato")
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
              <Heading>Nuevo contrato a futuro</Heading>
              <Text size="small" className="text-ui-fg-subtle">
                Ofrece una cosecha futura a un comprador. El contrato queda propuesto hasta que el comprador lo acepte.
              </Text>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Form.Field
                control={form.control}
                name="product_id"
                render={({ field: { onChange, ref, ...field } }) => (
                  <Form.Item>
                    <Form.Label>Producto</Form.Label>
                    <Form.Control>
                      <Select {...field} value={String(field.value)} onValueChange={onChange}>
                        <Select.Trigger ref={ref} data-testid="forward-contract-product_id">
                          <Select.Value placeholder="Elige un producto" />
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
                    <Form.ErrorMessage />
                  </Form.Item>
                )}
              />
              <Form.Field
                control={form.control}
                name="customer_id"
                render={({ field: { onChange, ref, ...field } }) => (
                  <Form.Item>
                    <Form.Label>Comprador</Form.Label>
                    <Form.Control>
                      <Select {...field} value={String(field.value)} onValueChange={onChange}>
                        <Select.Trigger ref={ref} data-testid="forward-contract-customer_id">
                          <Select.Value placeholder="Elige un comprador" />
                        </Select.Trigger>
                        <Select.Content>
                          {(buyers?.buyers ?? []).map((b) => (
                            <Select.Item key={b.customer_id} value={b.customer_id}>
                              {b.company_name ?? b.email}
                            </Select.Item>
                          ))}
                        </Select.Content>
                      </Select>
                    </Form.Control>
                    <Form.ErrorMessage />
                  </Form.Item>
                )}
              />
              {text("quantity", "Cantidad", { type: "number", min: "0" })}
              {text("unit", "Unidad", { placeholder: "kg, carga 125 kg, saco 60 kg" })}
              {text("price_per_unit", "Precio por unidad (COP)", { type: "number", min: "0" })}
              {text("advance_percentage", "Anticipo (%)", { type: "number", min: "0", max: "100" })}
              {text("harvest_window_start", "Cosecha desde", { type: "date" })}
              {text("harvest_window_end", "Cosecha hasta", { type: "date" })}
              {text("delivery_location", "Lugar de entrega", { placeholder: "Bodega, municipio" })}
              {text("min_quality", "Calidad mínima", { placeholder: "Ej.: Excelso, humedad <= 12%" }, true)}
            </div>
            <div className="bg-ui-bg-subtle flex items-center justify-between rounded-lg px-4 py-3">
              <Text size="small" className="text-ui-fg-subtle">
                Valor pactado {formatMoney(Number.isFinite(total) ? total : 0)}
              </Text>
              <Text size="small" weight="plus">
                Anticipo {formatMoney(Number.isFinite(advance) ? advance : 0)}
              </Text>
            </div>
          </div>
        </RouteFocusModal.Body>
        <RouteFocusModal.Footer>
          <div className="flex items-center justify-end gap-x-2">
            <RouteFocusModal.Close asChild>
              <Button size="small" variant="secondary">
                Cancelar
              </Button>
            </RouteFocusModal.Close>
            <Button size="small" type="submit" isLoading={create.isPending} data-testid="forward-contract-submit">
              Proponer contrato
            </Button>
          </div>
        </RouteFocusModal.Footer>
      </KeyboundForm>
    </RouteFocusModal.Form>
  )
}

const CreateForwardContractPage = () => (
  <RouteFocusModal>
    <RouteFocusModal.Title asChild>
      <span className="sr-only">Nuevo contrato a futuro</span>
    </RouteFocusModal.Title>
    <CreateForwardContractForm />
  </RouteFocusModal>
)

export default CreateForwardContractPage

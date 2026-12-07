import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createProductsWorkflow, createCustomersWorkflow } from "@medusajs/medusa/core-flows"
import {
  createForwardContractWorkflow,
  transitionForwardContractWorkflow,
} from "../workflows/forward-contract"
import ForwardContractModuleService from "../modules/forward-contract/service"

// Prueba de concepto: catálogo agro + ciclo completo de un contrato forward.
export default async function pocAgro({ container }: ExecArgs) {
  const run = Date.now().toString(36)
  const log = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const attrs: any = container.resolve("product_attribute")
  const sellers: any = container.resolve("seller")

  // 1. Atributos agro: configuración, sin tocar el código de Mercur/Medusa.
  const [variedad, calidad, humedad] = await attrs.createProductAttributes([
    { name: "Variedad", handle: `variedad-${run}`, type: "single_select", is_filterable: true },
    { name: "Calidad", handle: `calidad-${run}`, type: "single_select", is_filterable: true },
    { name: "Humedad máxima (%)", handle: `humedad-${run}`, type: "text" },
  ])
  const values = await attrs.createProductAttributeValues([
    { attribute_id: variedad.id, name: "Castillo" },
    { attribute_id: variedad.id, name: "Caturra" },
    { attribute_id: calidad.id, name: "Excelso" },
    { attribute_id: calidad.id, name: "Supremo" },
  ])
  log.info(`Atributos agro: ${[variedad, calidad, humedad].map((a: any) => a.name).join(", ")}`)

  // 2. Vendedor: una cooperativa cafetera.
  const coop = await sellers.createSellers({
    name: `Cooperativa Cafetera del Huila (prueba ${run})`,
    handle: `coop-huila-${run}`,
    email: `coop-huila-${run}@example.com`,
    currency_code: "cop",
    status: "open",
  })

  // 3. Producto agro con sus atributos.
  const { result: [cafe] } = await createProductsWorkflow(container).run({
    input: { products: [{ title: "Café pergamino seco", handle: `cafe-pergamino-${run}`, status: "published",
      options: [{ title: "Presentación", values: ["Carga 125 kg"] }],
      variants: [{ title: "Carga 125 kg", options: { "Presentación": "Carga 125 kg" }, prices: [] }] }] },
  })
  await link.create([
    { [Modules.PRODUCT]: { product_id: cafe.id }, seller: { seller_id: coop.id } },
    ...values.filter((v: any) => ["Castillo", "Excelso"].includes(v.name)).map((v: any) => ({
      [Modules.PRODUCT]: { product_id: cafe.id },
      product_attribute: { product_attribute_value_id: v.id },
    })),
  ])

  // 4. Comprador: una empresa tostadora.
  const { result: [tostadora] } = await createCustomersWorkflow(container).run({
    input: { customersData: [{ email: `compras-${run}@tostadora.example.com`, company_name: "Tostadora Andina (prueba)" }] },
  })

  // 4b. Empresa compradora (módulo "company" del Medusa B2B Starter) con el comprador como empleado.
  const companies: any = container.resolve("company")
  const empresa = await companies.createCompanies({ name: "Tostadora Andina S.A.S. (prueba)", email: `empresa-${run}@tostadora.example.com`, currency_code: "cop" })
  const empleado = await companies.createEmployees({ company_id: empresa.id, spending_limit: 100000000, is_admin: true })
  await link.create({ company: { employee_id: empleado.id }, [Modules.CUSTOMER]: { customer_id: tostadora.id } })
  log.info(`Empresa compradora ${empresa.name} con empleado comprador ${tostadora.email}`)

  // 5. Contrato forward: 50 cargas a $1.900.000 COP, cosecha mar-abr 2027, 30% de anticipo.
  const { result: contrato } = await createForwardContractWorkflow(container).run({
    input: {
      seller_id: coop.id, customer_id: tostadora.id, product_id: cafe.id,
      quantity: 50, unit: "carga 125 kg", price_per_unit: 1900000, currency_code: "cop",
      min_quality: "Excelso, humedad <= 12%",
      harvest_window_start: "2027-03-01", harvest_window_end: "2027-04-30",
      delivery_location: "Bodega Garzón, Huila", advance_percentage: 30,
    },
  })
  const { total, advance } = ForwardContractModuleService.amounts(contrato as any)
  log.info(`Contrato ${contrato.id}: total ${total} COP, anticipo ${advance} COP`)

  const step = (to: any, extra: any = {}) =>
    transitionForwardContractWorkflow(container).run({ input: { id: contrato.id, to, ...extra } })

  await step("accepted", { note: "Comprador acepta términos" })
  await step("advance_paid", { note: "Anticipo depositado en cuenta de garantía" })
  await step("in_progress", { note: "Floración reportada" })

  // Una transición inválida debe fallar.
  try { await step("proposed"); log.error("ERROR: se permitió volver a proposed") }
  catch (e: any) { log.info(`Bloqueado como se esperaba: ${e.message}`) }

  await step("delivered", { delivered_quantity: 48, quality_adjustment_pct: -2, note: "48 cargas, 2% de castigo por humedad" })
  await step("settled", { note: "Saldo pagado" })

  const { data: [final] } = await query.graph({
    entity: "forward_contract",
    fields: ["id", "status", "final_amount", "delivered_quantity", "events.from_status", "events.to_status", "events.data",
             "seller.name", "customer.email", "customer.employee.company.name", "product.title"],
    filters: { id: contrato.id },
  })
  log.info("RESULTADO " + JSON.stringify(final, null, 2))
}

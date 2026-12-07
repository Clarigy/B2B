import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { approveSellerWorkflow, createSellerAccountWorkflow } from "@mercurjs/core/workflows"
import { createCustomersWorkflow, createProductsWorkflow } from "@medusajs/medusa/core-flows"
import {
  CreateForwardContractInput,
  createForwardContractWorkflow,
  transitionForwardContractWorkflow,
} from "../workflows/forward-contract"
import type { TransitionInput } from "../modules/forward-contract/service"

const PASSWORD = "supersecret"
const COOP_EMAIL = "cooperativa@alitech.dev"

// Datos de demostración del módulo agro: una cooperativa con acceso al panel del
// vendedor, dos empresas compradoras y contratos en distintos estados.
export default async function seedAgro({ container }: ExecArgs) {
  const log = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const auth = container.resolve(Modules.AUTH)
  const companies = container.resolve("company") as {
    createCompanies: (d: Record<string, unknown>) => Promise<{ id: string; name: string }>
    createEmployees: (d: Record<string, unknown>) => Promise<{ id: string }>
  }

  const { data: existing } = await query.graph({ entity: "member", fields: ["id"], filters: { email: COOP_EMAIL } })
  if (existing.length) {
    log.info("Datos agro ya cargados; nada que hacer.")
    return
  }

  const reg = await auth.register("emailpass", { body: { email: COOP_EMAIL, password: PASSWORD } })
  const { result: coop } = await createSellerAccountWorkflow(container).run({
    input: {
      auth_identity_id: reg.authIdentity!.id,
      member_email: COOP_EMAIL,
      first_name: "Marta",
      last_name: "Cultivadora",
      seller: {
        name: "Cooperativa Cafetera del Huila",
        email: COOP_EMAIL,
        currency_code: "cop",
        description: "Cooperativa de pequeños productores de café y cacao.",
      },
    },
  })
  await approveSellerWorkflow(container).run({ input: { seller_id: coop.id } })

  const { result: products } = await createProductsWorkflow(container).run({
    input: {
      products: [
        {
          title: "Café pergamino seco", handle: "cafe-pergamino-seco-huila", status: "published",
          options: [{ title: "Presentación", values: ["Carga 125 kg"] }],
          variants: [{ title: "Carga 125 kg", options: { "Presentación": "Carga 125 kg" }, prices: [] }],
        },
        {
          title: "Cacao en grano fermentado", handle: "cacao-grano-huila", status: "published",
          options: [{ title: "Presentación", values: ["Saco 60 kg"] }],
          variants: [{ title: "Saco 60 kg", options: { "Presentación": "Saco 60 kg" }, prices: [] }],
        },
      ],
    },
  })
  await link.create(
    products.map((p) => ({ [Modules.PRODUCT]: { product_id: p.id }, seller: { seller_id: coop.id } }))
  )

  const buyers = [
    { company: "Tostadora Andina S.A.S.", email: "compras@tostadora.dev" },
    { company: "Chocolates del Valle S.A.", email: "abastecimiento@chocovalle.dev" },
  ]
  const customerIds: string[] = []
  for (const b of buyers) {
    const { result: [customer] } = await createCustomersWorkflow(container).run({
      input: { customersData: [{ email: b.email, company_name: b.company }] },
    })
    const company = await companies.createCompanies({ name: b.company, email: b.email, currency_code: "cop" })
    const employee = await companies.createEmployees({ company_id: company.id, spending_limit: 500000000, is_admin: true })
    await link.create({ company: { employee_id: employee.id }, [Modules.CUSTOMER]: { customer_id: customer.id } })
    customerIds.push(customer.id)
  }

  const [cafe, cacao] = products
  const plans: { input: Omit<CreateForwardContractInput, "seller_id">; steps: TransitionInput[] }[] = [
    {
      input: { product_id: cafe.id, customer_id: customerIds[0], quantity: 50, unit: "carga 125 kg", price_per_unit: 1900000,
        min_quality: "Excelso, humedad <= 12%", harvest_window_start: "2027-03-01", harvest_window_end: "2027-04-30",
        delivery_location: "Bodega Garzón, Huila", advance_percentage: 30 },
      steps: [],
    },
    {
      input: { product_id: cafe.id, customer_id: customerIds[0], quantity: 20, unit: "carga 125 kg", price_per_unit: 1850000,
        min_quality: "Supremo", harvest_window_start: "2026-10-01", harvest_window_end: "2026-12-15",
        delivery_location: "Bodega Pitalito, Huila", advance_percentage: 25 },
      steps: [
        { to: "accepted", note: "Términos aceptados por la tostadora" },
        { to: "advance_paid", note: "Anticipo depositado en cuenta de garantía" },
        { to: "in_progress", note: "Cosecha en curso" },
      ],
    },
    {
      input: { product_id: cacao.id, customer_id: customerIds[1], quantity: 8000, unit: "kg", price_per_unit: 14500,
        min_quality: "Fermentación >= 70%", harvest_window_start: "2026-08-01", harvest_window_end: "2026-09-30",
        delivery_location: "Centro de acopio Neiva", advance_percentage: 30 },
      steps: [
        { to: "accepted" },
        { to: "advance_paid" },
        { to: "in_progress" },
        { to: "delivered", delivered_quantity: 7800, quality_adjustment_pct: 1.5, note: "Prima por fermentación" },
        { to: "settled", note: "Saldo pagado" },
      ],
    },
  ]

  for (const plan of plans) {
    const { result: contract } = await createForwardContractWorkflow(container).run({
      input: { ...plan.input, seller_id: coop.id, currency_code: "cop" },
    })
    for (const step of plan.steps) {
      await transitionForwardContractWorkflow(container).run({ input: { id: contract.id, ...step } })
    }
  }

  log.info(`Cooperativa lista. Panel del vendedor: ${COOP_EMAIL} / ${PASSWORD}`)
}

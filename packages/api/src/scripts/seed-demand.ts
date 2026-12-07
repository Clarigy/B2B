import { ExecArgs } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { PURCHASE_REQUEST_MODULE } from "../modules/purchase-request"
import type PurchaseRequestModuleService from "../modules/purchase-request/service"
import { createPurchaseRequestWorkflow, CreatePurchaseRequestInput } from "../workflows/purchase-request"

const PASSWORD = "supersecret"

// Demostración del tablero de necesidades (correr después de seed-agro):
// da acceso a los compradores y publica necesidades abiertas. Se puede correr varias veces.
export default async function seedDemand({ container }: ExecArgs) {
  const log = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const auth = container.resolve(Modules.AUTH)
  const customers = container.resolve(Modules.CUSTOMER)
  const requests: PurchaseRequestModuleService = container.resolve(PURCHASE_REQUEST_MODULE)

  const find = async (email: string) =>
    (await query.graph({ entity: "customer", fields: ["id", "email", "has_account"], filters: { email } })).data[0]
  const product = async (handle: string) =>
    (await query.graph({ entity: "product", fields: ["id"], filters: { handle } })).data[0]

  // Acceso de los compradores (para la API /store y una futura tienda B2B).
  for (const email of ["compras@tostadora.dev", "abastecimiento@chocovalle.dev"]) {
    const customer = await find(email)
    if (!customer) throw new Error(`Falta el comprador ${email}: corre primero seed-agro`)
    const existing = await auth.listProviderIdentities({ entity_id: email, provider: "emailpass" })
    if (!existing.length) {
      const { authIdentity, error } = await auth.register("emailpass", { body: { email, password: PASSWORD } } as any)
      if (error || !authIdentity) throw new Error(error ?? "No se pudo registrar")
      await auth.updateAuthIdentities({ id: authIdentity.id, app_metadata: { customer_id: customer.id } })
    }
    if (!customer.has_account) await customers.updateCustomers(customer.id, { has_account: true } as any)
  }

  const [tostadora, chocovalle] = [await find("compras@tostadora.dev"), await find("abastecimiento@chocovalle.dev")]
  const [cafe, cacao] = [await product("cafe-pergamino-seco-huila"), await product("cacao-grano-huila")]

  const demand: CreatePurchaseRequestInput[] = [
    {
      customer_id: tostadora.id, product_id: cafe?.id, title: "Café pergamino seco para tostión 2027",
      description: "Buscamos café de origen Huila para nuestra línea de especialidad.",
      quantity: 40, unit: "carga 125 kg", min_quality: "Factor de rendimiento 92, humedad 10-12%",
      target_price_per_unit: 1800000, delivery_window_start: "2027-04-01", delivery_window_end: "2027-06-30",
      delivery_location: "Bodega Tostadora Andina, Bogotá", expires_at: "2027-02-28",
    },
    {
      customer_id: chocovalle.id, product_id: cacao?.id, title: "Cacao fino de aroma para cosecha de mitaca",
      description: "Se aceptan entregas parciales de varios productores.",
      quantity: 12000, unit: "kg", min_quality: "Fermentación >= 75%, humedad <= 7%",
      target_price_per_unit: 15200, delivery_window_start: "2027-05-01", delivery_window_end: "2027-07-31",
      delivery_location: "Planta Chocolates del Valle, Cali", expires_at: "2027-03-31",
    },
  ]
  for (const input of demand) {
    const [already] = await requests.listPurchaseRequests({ title: input.title, customer_id: input.customer_id })
    if (!already) await createPurchaseRequestWorkflow(container).run({ input })
  }

  log.info(`Necesidades listas. Compradores: compras@tostadora.dev y abastecimiento@chocovalle.dev / ${PASSWORD}`)
}

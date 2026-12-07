# ALITECH · Plataforma B2B + módulo agro

Núcleo B2B genérico (reutilizable para cualquier negocio) con módulos verticales encima. El primer vertical es una bolsa agro con **contratos forward** (compra a futuro de cosechas).

Estado: **prueba de concepto**. Base: [Mercur](https://github.com/mercurjs/mercur) 2.4 (marketplace multivendedor, MIT) sobre [Medusa](https://github.com/medusajs/medusa) 2.23 (MIT).

## Qué hay aquí

| Ruta | Qué es | Origen |
| --- | --- | --- |
| `packages/api` | Servidor (Medusa + Mercur) | Plantilla `basic` de Mercur |
| `apps/admin`, `apps/vendor` | Panel de administración y panel del vendedor | Plantilla de Mercur |
| `packages/api/src/modules/forward-contract` | Módulo de contratos a futuro: modelo, estados, liquidación, bitácora | Propio |
| `packages/api/src/workflows/forward-contract` | Flujos de creación y cambio de estado | Propio |
| `packages/api/src/api/admin/forward-contracts` | API admin: `GET/POST /admin/forward-contracts`, `POST /admin/forward-contracts/:id/transition` | Propio |
| `packages/api/src/modules/company` | Empresas compradoras y empleados con límite de gasto | Copiado del [Medusa B2B Starter](https://github.com/medusajs/b2b-starter) (MIT) |
| `packages/api/src/api/vendor/forward-contracts` | API del vendedor: lista, detalle, crear, cancelar o iniciar cosecha, notas (solo sus contratos) | Propio |
| `apps/vendor/src/routes/forward-contracts` | Pantallas del vendedor: lista, nuevo contrato, detalle con seguimiento | Propio |
| `apps/admin/src/routes/forward-contracts` | Pantallas del operador: lista de toda la bolsa, detalle, registro de entrega y liquidación | Propio |
| `packages/api/src/scripts/seed-agro.ts` | Datos de demostración: cooperativa, compradores y contratos en varios estados | Propio |
| `packages/api/src/modules/purchase-request` | Tablero de necesidades: el comprador publica lo que necesita y los cultivadores envían propuestas | Propio |
| `apps/vendor/src/routes/purchase-requests` | Tablero del cultivador: necesidades abiertas, enviar y retirar propuestas | Propio |
| `apps/admin/src/routes/purchase-requests` | Supervisión del operador: todas las necesidades y propuestas | Propio |
| `packages/api/src/modules/quote` | Cotizaciones adaptadas del Medusa B2B Starter a varios vendedores | Adaptado (MIT) |
| `apps/vendor/src/routes/quotes`, `apps/admin/src/routes/quotes` | Cotizaciones: el vendedor ajusta precios, conversa y envía; el operador supervisa | Propio |
| `packages/api/src/scripts/seed-demand.ts` | Acceso de los compradores y necesidades abiertas de demostración | Propio |
| `packages/api/src/scripts/poc-agro.ts` | Escenario de prueba completo (café del Huila) | Propio |

## Ciclo del contrato forward

`proposed → accepted → advance_paid → in_progress → delivered → settled`, con salidas `cancelled` (antes del anticipo) y `defaulted` (después). Cualquier otra transición se rechaza.

Quién puede mover cada estado: el vendedor solo cancela mientras está propuesto e inicia la cosecha después del anticipo; el operador (admin) puede hacer todas las transiciones, incluida la entrega con peso y ajuste por calidad. Ambos pueden agregar notas de seguimiento. Al entregar se calcula el valor final con el ajuste por calidad y el saldo pendiente descontando el anticipo.

## Tablero de necesidades

El comprador publica una necesidad (`POST /store/purchase-requests`: producto, cantidad, calidad, ventana y lugar de entrega, precio objetivo). Los cultivadores la ven en su panel y envían propuestas (`POST /vendor/purchase-requests/:id/proposals`); cada uno ve solo las suyas, nunca los precios de la competencia. Cuando el comprador acepta una (`POST /store/purchase-requests/:id/proposals/:proposal_id/accept`) nace un contrato a futuro ya aceptado. Se permiten entregas parciales de varios cultivadores: la necesidad queda adjudicada cuando se cubre toda la cantidad, y las propuestas pendientes se rechazan.

## Cotizaciones

Basadas en el módulo `quote` del Medusa B2B Starter, adaptado a un marketplace. El comprador pide cotización de su carrito (`POST /store/quotes` con `cart_id`) y se crea una cotización por cada vendedor del carrito, cada una con un pedido borrador que solo tiene los artículos de ese vendedor. El vendedor ajusta precio y cantidad por línea (`POST /vendor/quotes/:id/items/:item_id`), conversa con el comprador y envía o rechaza la cotización. Si el comprador acepta (`POST /store/quotes/:id/accept`), el borrador pasa a pedido pendiente del vendedor, enlazado a sus ofertas, y aparece en su panel de Pedidos. Pendiente: cobro del pedido aceptado y compensación completa si un paso intermedio falla.

## Protección contra la desintermediación

Cinco capas para que comprador y cultivador no se salgan de la plataforma después de conocerse:

1. **Chat mediado con filtro** (`packages/api/src/modules/trust/contact-guard.ts`): oculta teléfonos, correos, enlaces, direcciones colombianas y cuentas de redes o mensajería, también disfrazados ("tres cero cero...", "arroba gmail punto com", "315 555 1234", "Cra 7 No. 32-16"). Deja pasar precios, cantidades, fechas y porcentajes. Se aplica a mensajes de cotización, notas de contrato, propuestas, necesidades publicadas y solicitudes de servicio. Cada intento queda registrado con el texto original como evidencia; con 3 intentos en 30 días se emite `trust.contact_violation.alert` y la cuenta aparece "En revisión" en el panel admin (**Alertas de contacto**, `GET /admin/contact-violations`).
2. **Identidad revelada al pagar**: el cultivador ve al comprador como "Comprador #XXXX" en el tablero, las cotizaciones, los contratos y la lista de compradores. Empresa, correo, teléfono y dirección de la contraparte aparecen solo cuando el contrato está aceptado y con el anticipo en garantía (`advance_paid` en adelante). El comprador ve los datos del cultivador con la misma regla (`GET /store/forward-contracts/:id`).
3. **Valor que no existe por fuera**: libro de garantía (escrow) por contrato con depósitos, liberación al cultivador, devoluciones y comisión; reputación calculada solo con contratos de la plataforma (liquidados, incumplimientos, entregas a tiempo, ajuste por calidad, nivel Nuevo/Bronce/Plata/Oro); y solicitudes de transporte, crédito sobre la cosecha y seguro atadas a contratos vivos (`POST /vendor|store/forward-contracts/:id/services`, gestión en `POST /admin/service-requests/:id`). El escrow es un libro contable: el movimiento real de dinero depende de la pasarela que se integre.
4. **Términos de uso con cláusula de no elusión** (`packages/api/src/modules/trust/terms.ts`, borrador para revisión legal): 24 meses, penalidad de 3 veces la comisión eludida. Sin aceptar la versión vigente no se pueden enviar propuestas, crear contratos, enviar cotizaciones, publicar necesidades ni aceptar contratos (`/vendor/terms`, `/store/terms`).
5. **Comisión escalonada por recurrencia** (`packages/api/src/modules/forward-contract/commission.ts`): 5 % la relación nueva, 4 % desde 3 contratos liquidados con la misma pareja, 3 % desde 6 y 2 % desde 12. La tarifa queda fija al crear el contrato y se cobra al liquidar.

## Correr en local

Requisitos: Node 22+, Bun, PostgreSQL 13+, Redis.

```sh
bun install
cd packages/api
cp .env.template .env   # completar DATABASE_URL, cambiar JWT_SECRET y COOKIE_SECRET
./node_modules/.bin/medusa db:migrate
./node_modules/.bin/medusa exec ./src/scripts/seed.ts      # datos de ejemplo de Mercur
./node_modules/.bin/medusa exec ./src/scripts/seed-agro.ts # cooperativa y contratos de demostración
./node_modules/.bin/medusa exec ./src/scripts/seed-demand.ts # acceso de compradores y necesidades abiertas
./node_modules/.bin/medusa user -e admin@alitech.dev -p supersecret
./node_modules/.bin/medusa develop
# en otras terminales
cd apps/vendor && bun run dev   # http://localhost:7001/seller
cd apps/admin && bun run dev    # http://localhost:7000/dashboard
```

Accesos de demostración (solo local): vendedor `cooperativa@alitech.dev` / `supersecret`; operador `admin@alitech.dev` / `supersecret`; compradores (API `/store`) `compras@tostadora.dev` y `abastecimiento@chocovalle.dev` / `supersecret`.

## Pendiente

- Pantallas del comprador (tienda B2B): hoy publica necesidades y acepta propuestas por la API `/store`
- La lista de compradores que ve el vendedor muestra todas las empresas registradas; decidir si se limita
- Cobro de los pedidos que nacen de cotizaciones; aprobaciones de compra del B2B Starter
- Pasarela de pagos colombiana (PSE) y cuenta de garantía para anticipos
- Comisión escalonada también para pedidos de cotización (hoy usan las reglas de comisión de Mercur, que no distinguen recurrencia)
- Mercur expone en la tienda correo, teléfono y sitio web del vendedor; ocultarlos si se quiere la misma protección fuera de los contratos
- Notificar las alertas de contacto por correo o Slack (hoy van al registro y al panel admin)
- Fijar una versión estable de Mercur (hoy usa `2.4.2-canary.10`)

Documento de arquitectura: ver el doc del proyecto en Claude.

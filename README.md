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
| `packages/api/src/scripts/poc-agro.ts` | Escenario de prueba completo (café del Huila) | Propio |

## Ciclo del contrato forward

`proposed → accepted → advance_paid → in_progress → delivered → settled`, con salidas `cancelled` (antes del anticipo) y `defaulted` (después). Cualquier otra transición se rechaza. Al entregar se calcula el valor final con el ajuste por calidad y el saldo pendiente descontando el anticipo.

## Correr en local

Requisitos: Node 22+, Bun, PostgreSQL 13+, Redis.

```sh
bun install
cd packages/api
cp .env.template .env   # completar DATABASE_URL, cambiar JWT_SECRET y COOKIE_SECRET
./node_modules/.bin/medusa db:migrate
./node_modules/.bin/medusa exec ./src/scripts/seed.ts      # datos de ejemplo de Mercur
./node_modules/.bin/medusa exec ./src/scripts/poc-agro.ts  # escenario agro
./node_modules/.bin/medusa develop
```

## Pendiente

- Pantallas del contrato en los paneles de vendedor y admin
- Permisos: cada vendedor y comprador ve solo sus contratos (rutas `/vendor` y `/store`)
- Cotizaciones y aprobaciones del B2B Starter
- Pasarela de pagos colombiana (PSE) y cuenta de garantía para anticipos
- Fijar una versión estable de Mercur (hoy usa `2.4.2-canary.10`)

Documento de arquitectura: ver el doc del proyecto en Claude.

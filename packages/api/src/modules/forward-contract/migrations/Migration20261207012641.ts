import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261207012641 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "forward_contract" ("id" text not null, "seller_id" text not null, "customer_id" text not null, "product_id" text not null, "variant_id" text null, "quantity" integer not null, "unit" text not null default 'kg', "price_per_unit" numeric not null, "currency_code" text not null default 'cop', "min_quality" text null, "harvest_window_start" timestamptz not null, "harvest_window_end" timestamptz not null, "delivery_location" text not null, "advance_percentage" integer not null default 30, "status" text check ("status" in ('proposed', 'accepted', 'advance_paid', 'in_progress', 'delivered', 'settled', 'cancelled', 'defaulted')) not null default 'proposed', "delivered_quantity" integer null, "quality_adjustment_pct" integer null, "final_amount" numeric null, "metadata" jsonb null, "raw_price_per_unit" jsonb not null, "raw_final_amount" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "forward_contract_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_forward_contract_deleted_at" ON "forward_contract" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_forward_contract_seller_id" ON "forward_contract" ("seller_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_forward_contract_customer_id" ON "forward_contract" ("customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_forward_contract_status" ON "forward_contract" ("status") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "forward_contract_event" ("id" text not null, "from_status" text null, "to_status" text not null, "actor" text null, "note" text null, "data" jsonb null, "contract_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "forward_contract_event_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_forward_contract_event_contract_id" ON "forward_contract_event" ("contract_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_forward_contract_event_deleted_at" ON "forward_contract_event" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "forward_contract_event" add constraint "forward_contract_event_contract_id_foreign" foreign key ("contract_id") references "forward_contract" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "forward_contract_event" drop constraint if exists "forward_contract_event_contract_id_foreign";`);

    this.addSql(`drop table if exists "forward_contract" cascade;`);

    this.addSql(`drop table if exists "forward_contract_event" cascade;`);
  }

}

import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261207045947 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "purchase_request" ("id" text not null, "customer_id" text not null, "product_id" text null, "title" text not null, "description" text null, "quantity" integer not null, "unit" text not null default 'kg', "min_quality" text null, "target_price_per_unit" numeric null, "currency_code" text not null default 'cop', "delivery_window_start" timestamptz not null, "delivery_window_end" timestamptz not null, "delivery_location" text not null, "expires_at" timestamptz null, "status" text check ("status" in ('open', 'awarded', 'closed', 'cancelled')) not null default 'open', "metadata" jsonb null, "raw_target_price_per_unit" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "purchase_request_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_purchase_request_deleted_at" ON "purchase_request" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_purchase_request_customer_id" ON "purchase_request" ("customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_purchase_request_status" ON "purchase_request" ("status") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "request_proposal" ("id" text not null, "seller_id" text not null, "product_id" text not null, "quantity" integer not null, "price_per_unit" numeric not null, "advance_percentage" real not null default 30, "harvest_window_start" timestamptz not null, "harvest_window_end" timestamptz not null, "notes" text null, "status" text check ("status" in ('pending', 'accepted', 'rejected', 'withdrawn')) not null default 'pending', "forward_contract_id" text null, "request_id" text not null, "raw_price_per_unit" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "request_proposal_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_request_proposal_request_id" ON "request_proposal" ("request_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_request_proposal_deleted_at" ON "request_proposal" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_request_proposal_seller_id" ON "request_proposal" ("seller_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "request_proposal" add constraint "request_proposal_request_id_foreign" foreign key ("request_id") references "purchase_request" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "request_proposal" drop constraint if exists "request_proposal_request_id_foreign";`);

    this.addSql(`drop table if exists "purchase_request" cascade;`);

    this.addSql(`drop table if exists "request_proposal" cascade;`);
  }

}

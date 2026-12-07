import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261207213421 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "forward_contract_escrow_entry" ("id" text not null, "type" text check ("type" in ('deposit', 'release', 'refund', 'commission')) not null, "amount" numeric not null, "note" text null, "reference" text null, "contract_id" text not null, "raw_amount" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "forward_contract_escrow_entry_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_forward_contract_escrow_entry_contract_id" ON "forward_contract_escrow_entry" ("contract_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_forward_contract_escrow_entry_deleted_at" ON "forward_contract_escrow_entry" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "forward_contract_escrow_entry" add constraint "forward_contract_escrow_entry_contract_id_foreign" foreign key ("contract_id") references "forward_contract" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "forward_contract" add column if not exists "commission_rate" real null, add column if not exists "commission_tier" text null, add column if not exists "commission_amount" numeric null, add column if not exists "seller_payout" numeric null, add column if not exists "raw_commission_amount" jsonb null, add column if not exists "raw_seller_payout" jsonb null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "forward_contract_escrow_entry" cascade;`);

    this.addSql(`alter table if exists "forward_contract" drop column if exists "commission_rate", drop column if exists "commission_tier", drop column if exists "commission_amount", drop column if exists "seller_payout", drop column if exists "raw_commission_amount", drop column if exists "raw_seller_payout";`);
  }

}

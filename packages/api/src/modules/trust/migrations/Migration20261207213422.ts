import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261207213422 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "contact_violation" ("id" text not null, "actor_type" text check ("actor_type" in ('customer', 'seller')) not null, "actor_id" text not null, "author_id" text null, "seller_id" text null, "customer_id" text null, "context" text not null, "context_id" text null, "kinds" jsonb not null, "original_text" text not null, "redacted_text" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "contact_violation_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_contact_violation_deleted_at" ON "contact_violation" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_contact_violation_actor_type_actor_id" ON "contact_violation" ("actor_type", "actor_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "service_request" ("id" text not null, "contract_id" text not null, "type" text check ("type" in ('logistics', 'credit', 'insurance')) not null, "status" text check ("status" in ('requested', 'in_review', 'offered', 'active', 'rejected', 'cancelled')) not null default 'requested', "requested_by_type" text check ("requested_by_type" in ('customer', 'seller', 'admin')) not null, "requested_by_id" text not null, "notes" text null, "provider" text null, "operator_note" text null, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "service_request_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_service_request_deleted_at" ON "service_request" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_service_request_contract_id" ON "service_request" ("contract_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "terms_acceptance" ("id" text not null, "actor_type" text check ("actor_type" in ('customer', 'seller')) not null, "actor_id" text not null, "accepted_by" text null, "version" text not null, "ip" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "terms_acceptance_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_terms_acceptance_deleted_at" ON "terms_acceptance" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_terms_acceptance_actor_type_actor_id_version" ON "terms_acceptance" ("actor_type", "actor_id", "version") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "contact_violation" cascade;`);

    this.addSql(`drop table if exists "service_request" cascade;`);

    this.addSql(`drop table if exists "terms_acceptance" cascade;`);
  }

}

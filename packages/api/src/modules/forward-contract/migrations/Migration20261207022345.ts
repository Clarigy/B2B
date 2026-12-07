import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261207022345 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "forward_contract" alter column "advance_percentage" type real using ("advance_percentage"::real);`);
    this.addSql(`alter table if exists "forward_contract" alter column "quality_adjustment_pct" type real using ("quality_adjustment_pct"::real);`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "forward_contract" alter column "advance_percentage" type integer using ("advance_percentage"::integer);`);
    this.addSql(`alter table if exists "forward_contract" alter column "quality_adjustment_pct" type integer using ("quality_adjustment_pct"::integer);`);
  }

}

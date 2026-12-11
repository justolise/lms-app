ALTER TABLE "catalogue_items" ADD COLUMN "replacement_amount_minor_units" integer;--> statement-breakpoint
ALTER TABLE "copies" ADD COLUMN "replacement_amount_minor_units" integer;--> statement-breakpoint
ALTER TABLE "catalogue_items" ADD CONSTRAINT "catalogue_items_replacement_amount_non_negative" CHECK ("replacement_amount_minor_units" IS NULL OR "replacement_amount_minor_units" >= 0);--> statement-breakpoint
ALTER TABLE "copies" ADD CONSTRAINT "copies_replacement_amount_non_negative" CHECK ("replacement_amount_minor_units" IS NULL OR "replacement_amount_minor_units" >= 0);

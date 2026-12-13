CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"amount_minor_units" integer NOT NULL,
	"currency" varchar(3) DEFAULT 'KES' NOT NULL,
	"method" varchar(30) NOT NULL,
	"status" varchar(20) DEFAULT 'PENDING' NOT NULL,
	"reference" varchar(100),
	"mpesa_checkout_request_id" varchar(120),
	"mpesa_receipt_number" varchar(64),
	"fine_entry_id" uuid,
	"received_by_user_id" uuid,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_amount_positive" CHECK ("amount_minor_units" > 0)
);
--> statement-breakpoint
CREATE TABLE "payment_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"payment_id" uuid NOT NULL,
	"event_type" varchar(40) NOT NULL,
	"payload" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_fine_entry_id_fine_entries_id_fk" FOREIGN KEY ("fine_entry_id") REFERENCES "public"."fine_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_tenant_user_fk" FOREIGN KEY ("tenant_id","user_id") REFERENCES "public"."users"("tenant_id","id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "payments_mpesa_checkout_unique" ON "payments" USING btree ("tenant_id","mpesa_checkout_request_id") WHERE "mpesa_checkout_request_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "payments_mpesa_receipt_unique" ON "payments" USING btree ("tenant_id","mpesa_receipt_number") WHERE "mpesa_receipt_number" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "payments_tenant_user_idx" ON "payments" USING btree ("tenant_id","user_id");--> statement-breakpoint
CREATE INDEX "payment_events_payment_idx" ON "payment_events" USING btree ("tenant_id","payment_id");--> statement-breakpoint

ALTER TABLE "public"."payments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."payments" FORCE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON "public"."payments"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

ALTER TABLE "public"."payment_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."payment_events" FORCE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON "public"."payment_events"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "public"."payments" TO "lms_app";
GRANT SELECT, INSERT ON TABLE "public"."payment_events" TO "lms_app";

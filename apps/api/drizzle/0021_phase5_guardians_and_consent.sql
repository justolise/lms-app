CREATE TABLE "guardian_relationships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"guardian_user_id" uuid NOT NULL,
	"minor_user_id" uuid NOT NULL,
	"relationship" varchar(50) DEFAULT 'PARENT' NOT NULL,
	"verified_at" timestamp with time zone,
	"verified_by_user_id" uuid,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guardian_relationships_distinct_users" CHECK ("guardian_user_id" <> "minor_user_id")
);
--> statement-breakpoint
CREATE TABLE "consent_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"relationship_id" uuid NOT NULL,
	"guardian_user_id" uuid NOT NULL,
	"minor_user_id" uuid NOT NULL,
	"consent_scope" varchar(50) DEFAULT 'BORROWING_AND_HISTORY' NOT NULL,
	"evidence_notes" text,
	"consented_at" timestamp with time zone DEFAULT now() NOT NULL,
	"revoked_at" timestamp with time zone,
	"recorded_by_user_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "guardian_relationships" ADD CONSTRAINT "guardian_relationships_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guardian_relationships" ADD CONSTRAINT "guardian_relationships_guardian_fk" FOREIGN KEY ("tenant_id","guardian_user_id") REFERENCES "public"."users"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guardian_relationships" ADD CONSTRAINT "guardian_relationships_minor_fk" FOREIGN KEY ("tenant_id","minor_user_id") REFERENCES "public"."users"("tenant_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_records" ADD CONSTRAINT "consent_records_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_records" ADD CONSTRAINT "consent_records_relationship_id_guardian_relationships_id_fk" FOREIGN KEY ("relationship_id") REFERENCES "public"."guardian_relationships"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "guardian_relationships_unique" ON "guardian_relationships" USING btree ("tenant_id","guardian_user_id","minor_user_id");--> statement-breakpoint
CREATE INDEX "consent_records_relationship_idx" ON "consent_records" USING btree ("tenant_id","relationship_id");--> statement-breakpoint

ALTER TABLE "public"."guardian_relationships" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."guardian_relationships" FORCE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON "public"."guardian_relationships"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

ALTER TABLE "public"."consent_records" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."consent_records" FORCE ROW LEVEL SECURITY;
CREATE POLICY "tenant_isolation" ON "public"."consent_records"
  USING (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid)
  WITH CHECK (tenant_id = NULLIF(current_setting('app.tenant_id', true), '')::uuid);

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "public"."guardian_relationships" TO "lms_app";
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "public"."consent_records" TO "lms_app";

CREATE SEQUENCE "public"."sync_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1;--> statement-breakpoint
CREATE TABLE "meditations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"client_id" text NOT NULL,
	"passage" jsonb,
	"answers" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"references" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"deleted_at" timestamp with time zone,
	"change_seq" bigint DEFAULT nextval('sync_seq') NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "journal_entries" ADD COLUMN "client_id" text;--> statement-breakpoint
UPDATE "journal_entries" SET "client_id" = "id"::text WHERE "client_id" IS NULL;--> statement-breakpoint
ALTER TABLE "journal_entries" ALTER COLUMN "client_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "journal_entries" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "journal_entries" ADD COLUMN "change_seq" bigint DEFAULT nextval('sync_seq') NOT NULL;--> statement-breakpoint
ALTER TABLE "meditations" ADD CONSTRAINT "meditations_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "meditations_client_uq" ON "meditations" USING btree ("user_id","client_id");--> statement-breakpoint
CREATE INDEX "meditations_seq_idx" ON "meditations" USING btree ("user_id","change_seq");--> statement-breakpoint
CREATE UNIQUE INDEX "journal_entries_client_uq" ON "journal_entries" USING btree ("user_id","client_id");--> statement-breakpoint
CREATE INDEX "journal_entries_seq_idx" ON "journal_entries" USING btree ("user_id","change_seq");
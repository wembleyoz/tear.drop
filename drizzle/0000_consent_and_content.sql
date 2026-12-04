CREATE TYPE "public"."conversation_item_kind" AS ENUM('person', 'witness', 'card', 'tear');--> statement-breakpoint
CREATE TABLE "conversation_items" (
	"conversation_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"kind" "conversation_item_kind" NOT NULL,
	"payload" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "conversation_items_conversation_id_position_pk" PRIMARY KEY("conversation_id","position")
);
--> statement-breakpoint
CREATE TABLE "conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"agent_session_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	CONSTRAINT "conversations_agent_session_id_unique" UNIQUE("agent_session_id")
);
--> statement-breakpoint
CREATE TABLE "tears" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"conversation_id" uuid,
	"sentence" text NOT NULL,
	"card_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_consents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"version" text NOT NULL,
	"given_at" timestamp with time zone DEFAULT now() NOT NULL,
	"withdrawn_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "conversation_items" ADD CONSTRAINT "conversation_items_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tears" ADD CONSTRAINT "tears_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "conversations_user_created_idx" ON "conversations" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "tears_user_created_idx" ON "tears" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "tears_conversation_idx" ON "tears" USING btree ("conversation_id");--> statement-breakpoint
CREATE INDEX "user_consents_user_given_idx" ON "user_consents" USING btree ("user_id","given_at");--> statement-breakpoint
CREATE UNIQUE INDEX "user_consents_active_idx" ON "user_consents" USING btree ("user_id","version") WHERE "user_consents"."withdrawn_at" is null;
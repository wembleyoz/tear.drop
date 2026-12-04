CREATE TABLE "session_removals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"agent_session_id" text,
	"session_created_at" timestamp with time zone NOT NULL,
	"requested_at" timestamp with time zone DEFAULT now() NOT NULL,
	"tried_at" timestamp with time zone,
	"removed_at" timestamp with time zone,
	CONSTRAINT "session_removals_agent_session_id_unique" UNIQUE("agent_session_id")
);
--> statement-breakpoint
CREATE INDEX "session_removals_created_idx" ON "session_removals" USING btree ("session_created_at");
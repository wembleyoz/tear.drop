CREATE TABLE "conversation_days" (
	"day" date NOT NULL,
	"source" text DEFAULT '' NOT NULL,
	"campaign" text DEFAULT '' NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "conversation_days_day_source_campaign_pk" PRIMARY KEY("day","source","campaign")
);

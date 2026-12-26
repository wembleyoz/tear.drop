CREATE TABLE "practice_entries" (
	"user_id" text NOT NULL,
	"id" uuid NOT NULL,
	"payload" text NOT NULL,
	"ended_at" timestamp with time zone NOT NULL,
	CONSTRAINT "practice_entries_user_id_id_pk" PRIMARY KEY("user_id","id")
);

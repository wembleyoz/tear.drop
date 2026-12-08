CREATE TABLE "chat_steps" (
	"day" date NOT NULL,
	"step" text NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "chat_steps_day_step_pk" PRIMARY KEY("day","step")
);

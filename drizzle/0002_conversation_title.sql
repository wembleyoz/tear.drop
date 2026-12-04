-- The development branch may already have this column from an earlier draft, hence IF NOT EXISTS.
ALTER TABLE "conversations" ADD COLUMN IF NOT EXISTS "title" text;

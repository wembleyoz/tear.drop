-- The Light a person marks as recognized in a tear, encrypted. Nullable: empty until marked.
ALTER TABLE "tears" ADD COLUMN IF NOT EXISTS "recognized" text;

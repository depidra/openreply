-- AlterTable
ALTER TABLE "Workspace" ADD COLUMN "bypassCooldownUsernames" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

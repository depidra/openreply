-- AlterTable
ALTER TABLE "Automation" ADD COLUMN "dmMessageB" TEXT,
ADD COLUMN "humanDelayEnabled" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "DmLog" ADD COLUMN "abVariant" TEXT;

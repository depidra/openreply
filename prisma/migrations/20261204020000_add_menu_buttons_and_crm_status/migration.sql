-- CreateEnum
CREATE TYPE "CrmStatus" AS ENUM ('NEW', 'CONTACTED', 'ORDERED', 'CANCELLED');

-- AlterTable
ALTER TABLE "Automation" ADD COLUMN "menuButtons" JSONB;

-- AlterTable
ALTER TABLE "DmLog" ADD COLUMN "crmStatus" "CrmStatus" NOT NULL DEFAULT 'NEW';

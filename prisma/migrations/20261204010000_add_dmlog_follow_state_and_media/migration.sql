-- CreateEnum
CREATE TYPE "FollowState" AS ENUM ('UNKNOWN', 'ALREADY_FOLLOWING', 'NOT_FOLLOWING', 'CONVERTED_FROM_DM');

-- AlterTable
ALTER TABLE "DmLog" ADD COLUMN "mediaId" TEXT,
ADD COLUMN "followState" "FollowState" NOT NULL DEFAULT 'UNKNOWN';

-- CreateIndex
CREATE INDEX "DmLog_followState_idx" ON "DmLog"("followState");

-- CreateIndex
CREATE INDEX "DmLog_mediaId_idx" ON "DmLog"("mediaId");

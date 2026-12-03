-- CreateTable
CREATE TABLE "CampaignPreset" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "subtitle" TEXT NOT NULL DEFAULT '',
    "campaignName" TEXT NOT NULL,
    "triggerScope" TEXT NOT NULL DEFAULT 'any',
    "keywords" TEXT NOT NULL DEFAULT '',
    "dmTriggerEnabled" BOOLEAN NOT NULL DEFAULT true,
    "publicReplyEnabled" BOOLEAN NOT NULL DEFAULT true,
    "publicReplyMessages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "openingDmEnabled" BOOLEAN NOT NULL DEFAULT true,
    "openingDmMessage" TEXT NOT NULL DEFAULT '',
    "openingDmButtonLabel" TEXT NOT NULL DEFAULT 'Fiyat Listesini Gör',
    "requireFollow" BOOLEAN NOT NULL DEFAULT true,
    "followPromptMessage" TEXT NOT NULL DEFAULT '',
    "followPromptButtonLabel" TEXT NOT NULL DEFAULT 'Takip Ediyorum',
    "followUpEnabled" BOOLEAN NOT NULL DEFAULT true,
    "followUpMessage" TEXT NOT NULL DEFAULT '',
    "followUpDelayMinutes" INTEGER NOT NULL DEFAULT 45,
    "dmMessage" TEXT NOT NULL,
    "whatsappUrl" TEXT NOT NULL DEFAULT '',
    "linkButtonLabel" TEXT NOT NULL DEFAULT 'WhatsApp''tan Yazın',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CampaignPreset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CampaignPreset_workspaceId_idx" ON "CampaignPreset"("workspaceId");

-- AddForeignKey
ALTER TABLE "CampaignPreset" ADD CONSTRAINT "CampaignPreset_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

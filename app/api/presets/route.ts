import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import {
  canManageWorkspace,
  getCurrentWorkspaceContext,
} from "@/lib/workspace-access";
import { DEFAULT_TR_PRESETS } from "@/lib/templates/default-presets";

const presetSchema = z.object({
  label: z.string().min(1).max(100),
  subtitle: z.string().max(240).optional().default(""),
  campaignName: z.string().min(1).max(100),
  triggerScope: z.enum(["any", "specific", "next"]).optional().default("any"),
  keywords: z.string().max(500).optional().default(""),
  dmTriggerEnabled: z.boolean().optional().default(true),
  publicReplyEnabled: z.boolean().optional().default(true),
  publicReplyMessages: z.array(z.string().max(500)).optional().default([]),
  openingDmEnabled: z.boolean().optional().default(true),
  openingDmMessage: z.string().max(1000).optional().default(""),
  openingDmButtonLabel: z.string().max(20).optional().default("Fiyat Listesini Gör"),
  requireFollow: z.boolean().optional().default(true),
  followPromptMessage: z.string().max(1000).optional().default(""),
  followPromptButtonLabel: z.string().max(20).optional().default("Takip Ediyorum"),
  followUpEnabled: z.boolean().optional().default(true),
  followUpMessage: z.string().max(1000).optional().default(""),
  followUpDelayMinutes: z.number().int().min(0).max(1440).optional().default(45),
  dmMessage: z.string().min(1).max(1000),
  whatsappUrl: z.string().max(500).optional().default(""),
  linkButtonLabel: z.string().max(20).optional().default("WhatsApp'tan Yazın"),
});

export async function GET() {
  const context = await getCurrentWorkspaceContext();
  if (!context) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  let presets = await prisma.campaignPreset.findMany({
    where: { workspaceId: context.workspaceId },
    orderBy: { createdAt: "asc" },
  });

  // Auto-seed the 3 default Turkish presets once per workspace.
  if (presets.length === 0) {
    await prisma.campaignPreset.createMany({
      data: DEFAULT_TR_PRESETS.map((p) => ({
        ...p,
        workspaceId: context.workspaceId,
      })),
    });
    presets = await prisma.campaignPreset.findMany({
      where: { workspaceId: context.workspaceId },
      orderBy: { createdAt: "asc" },
    });
  }

  return NextResponse.json({ success: true, data: presets });
}

export async function POST(request: NextRequest) {
  const context = await getCurrentWorkspaceContext();
  if (!context) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageWorkspace(context.role)) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = presetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Invalid template data", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const created = await prisma.campaignPreset.create({
    data: {
      ...parsed.data,
      workspaceId: context.workspaceId,
    },
  });

  return NextResponse.json({ success: true, data: created }, { status: 201 });
}

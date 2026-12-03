import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import {
  canManageWorkspace,
  getCurrentWorkspaceContext,
} from "@/lib/workspace-access";

const updateSchema = z.object({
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

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const context = await getCurrentWorkspaceContext();
  if (!context) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageWorkspace(context.role)) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const existing = await prisma.campaignPreset.findFirst({
    where: { id, workspaceId: context.workspaceId },
    select: { id: true },
  });
  if (!existing) {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: "Invalid template data", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const updated = await prisma.campaignPreset.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ success: true, data: updated });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const context = await getCurrentWorkspaceContext();
  if (!context) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageWorkspace(context.role)) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const deleted = await prisma.campaignPreset.deleteMany({
    where: { id, workspaceId: context.workspaceId },
  });
  if (deleted.count === 0) {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}

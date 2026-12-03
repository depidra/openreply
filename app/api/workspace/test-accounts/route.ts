import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import {
  canManageWorkspace,
  getCurrentWorkspaceContext,
} from "@/lib/workspace-access";

const updateSchema = z.object({
  usernames: z.array(z.string().max(64)).max(50),
});

function normalizeUsernames(list: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const cleaned = raw.replace(/^@+/, "").trim().toLowerCase();
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    out.push(cleaned);
  }
  return out;
}

export async function GET() {
  const context = await getCurrentWorkspaceContext();
  if (!context) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  const ws = await prisma.workspace.findUnique({
    where: { id: context.workspaceId },
    select: { bypassCooldownUsernames: true },
  });
  return NextResponse.json({
    success: true,
    data: { usernames: ws?.bypassCooldownUsernames ?? [] },
  });
}

export async function PUT(request: NextRequest) {
  const context = await getCurrentWorkspaceContext();
  if (!context) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageWorkspace(context.role)) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Invalid list" }, { status: 400 });
  }

  const usernames = normalizeUsernames(parsed.data.usernames);
  await prisma.workspace.update({
    where: { id: context.workspaceId },
    data: { bypassCooldownUsernames: usernames },
  });

  return NextResponse.json({ success: true, data: { usernames } });
}

export async function DELETE() {
  const context = await getCurrentWorkspaceContext();
  if (!context) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!canManageWorkspace(context.role)) {
    return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
  }

  const deleted = await prisma.dmLog.deleteMany({
    where: { workspaceId: context.workspaceId },
  });

  return NextResponse.json({ success: true, data: { deletedCount: deleted.count } });
}

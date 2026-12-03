import { NextRequest, NextResponse } from "next/server";
import { getCurrentWorkspaceId } from "@/lib/auth";
import { prisma } from "@/lib/db/client";
import { DmStatus, FollowState, CrmStatus, Prisma } from "@/app/generated/prisma/client";

function getRangeStart(range: string | null): Date | null {
  const now = new Date();
  if (range === "today") {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Istanbul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const dateKey = formatter.format(now);
    return new Date(`${dateKey}T00:00:00+03:00`);
  }
  if (range === "7d") {
    return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  }
  if (range === "30d") {
    return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  }
  return null;
}

export async function GET(request: NextRequest) {
  const workspaceId = await getCurrentWorkspaceId();
  if (!workspaceId) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const searchParams = request.nextUrl.searchParams;
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10));
  const limit = Math.min(
    50,
    Math.max(1, Number.parseInt(searchParams.get("limit") ?? "20", 10))
  );
  const status = searchParams.get("status");
  const followState = searchParams.get("followState");
  const instagramAccountId = searchParams.get("instagramAccountId");
  const automationId = searchParams.get("automationId");
  const range = searchParams.get("range") ?? "all";
  const q = (searchParams.get("q") ?? "").trim();
  const skip = (page - 1) * limit;

  const parsedStatus =
    status && Object.values(DmStatus).includes(status as DmStatus)
      ? (status as DmStatus)
      : null;

  const parsedFollowState =
    followState && Object.values(FollowState).includes(followState as FollowState)
      ? (followState as FollowState)
      : null;

  const rangeStart = getRangeStart(range);

  // Base filter shared by summary stats & Reel leaderboard (without status/followState filter).
  const baseWhere: Prisma.DmLogWhereInput = {
    workspaceId,
    ...(instagramAccountId && instagramAccountId !== "all"
      ? { instagramAccountId }
      : {}),
    ...(automationId && automationId !== "all" ? { automationId } : {}),
    ...(rangeStart ? { createdAt: { gte: rangeStart } } : {}),
  };

  const where: Prisma.DmLogWhereInput = {
    ...baseWhere,
    ...(parsedStatus ? { status: parsedStatus } : {}),
    ...(parsedFollowState ? { followState: parsedFollowState } : {}),
    ...(q
      ? {
          OR: [
            { commenterName: { contains: q, mode: "insensitive" } },
            { commentText: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const clickWhere: Prisma.LinkClickWhereInput = {
    workspaceId,
    ...(instagramAccountId && instagramAccountId !== "all"
      ? { instagramAccountId }
      : {}),
    ...(automationId && automationId !== "all" ? { automationId } : {}),
    ...(rangeStart ? { createdAt: { gte: rangeStart } } : {}),
  };

  const [logs, total, allScopeLogs, totalClicks, campaigns] = await Promise.all([
    prisma.dmLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
      include: {
        automation: { select: { name: true, keywords: true, postUrl: true } },
        instagramAccount: { select: { username: true } },
      },
    }),
    prisma.dmLog.count({ where }),
    prisma.dmLog.findMany({
      where: baseWhere,
      select: {
        commenterId: true,
        status: true,
        followState: true,
        mediaId: true,
        createdAt: true,
        automation: { select: { name: true, postId: true, postUrl: true } },
      },
    }),
    prisma.linkClick.count({ where: clickWhere }),
    prisma.automation.findMany({
      where: {
        workspaceId,
        ...(instagramAccountId && instagramAccountId !== "all"
          ? { instagramAccountId }
          : {}),
      },
      select: { id: true, name: true },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  // Deduplicate follower funnel counts by unique commenterId so a person who
  // commented + tapped a button isn't double-counted.
  const userBestFollow = new Map<string, FollowState>();
  const rank: Record<FollowState, number> = {
    UNKNOWN: 0,
    NOT_FOLLOWING: 1,
    ALREADY_FOLLOWING: 2,
    CONVERTED_FROM_DM: 3,
  };

  let totalSent = 0;

  interface ReelAgg {
    mediaId: string;
    postUrl: string | null;
    totalDms: number;
    convertedUsers: Set<string>;
    followingUsers: Set<string>;
    notFollowingUsers: Set<string>;
    campaigns: Set<string>;
    lastActivityAt: Date;
  }
  const reelMap = new Map<string, ReelAgg>();

  for (const row of allScopeLogs) {
    if (row.status === "SENT") totalSent += 1;

    const prev = userBestFollow.get(row.commenterId);
    if (!prev || rank[row.followState] > rank[prev]) {
      userBestFollow.set(row.commenterId, row.followState);
    }

    const effectiveMediaId = row.mediaId || row.automation.postId;
    if (effectiveMediaId) {
      let agg = reelMap.get(effectiveMediaId);
      if (!agg) {
        agg = {
          mediaId: effectiveMediaId,
          postUrl: row.automation.postUrl ?? null,
          totalDms: 0,
          convertedUsers: new Set<string>(),
          followingUsers: new Set<string>(),
          notFollowingUsers: new Set<string>(),
          campaigns: new Set<string>(),
          lastActivityAt: row.createdAt,
        };
        reelMap.set(effectiveMediaId, agg);
      }
      if (!agg.postUrl && row.automation.postUrl) {
        agg.postUrl = row.automation.postUrl;
      }
      if (row.status === "SENT") agg.totalDms += 1;
      agg.campaigns.add(row.automation.name);
      if (row.createdAt > agg.lastActivityAt) {
        agg.lastActivityAt = row.createdAt;
      }
      if (row.followState === "CONVERTED_FROM_DM") {
        agg.convertedUsers.add(row.commenterId);
        agg.notFollowingUsers.delete(row.commenterId);
      } else if (row.followState === "ALREADY_FOLLOWING") {
        agg.followingUsers.add(row.commenterId);
      } else if (
        row.followState === "NOT_FOLLOWING" &&
        !agg.convertedUsers.has(row.commenterId)
      ) {
        agg.notFollowingUsers.add(row.commenterId);
      }
    }
  }

  let convertedFromDm = 0;
  let alreadyFollowing = 0;
  let notFollowing = 0;
  let unknown = 0;

  for (const state of userBestFollow.values()) {
    if (state === "CONVERTED_FROM_DM") convertedFromDm += 1;
    else if (state === "ALREADY_FOLLOWING") alreadyFollowing += 1;
    else if (state === "NOT_FOLLOWING") notFollowing += 1;
    else unknown += 1;
  }

  const followGateAttempts = convertedFromDm + notFollowing;
  const conversionRate =
    followGateAttempts > 0
      ? Math.round((convertedFromDm / followGateAttempts) * 100)
      : 0;

  const topReels = [...reelMap.values()]
    .map((r) => ({
      mediaId: r.mediaId,
      postUrl: r.postUrl,
      totalDms: r.totalDms,
      convertedFollowers: r.convertedUsers.size,
      alreadyFollowing: r.followingUsers.size,
      notFollowing: r.notFollowingUsers.size,
      campaigns: [...r.campaigns],
      lastActivityAt: r.lastActivityAt.toISOString(),
    }))
    .sort(
      (a, b) =>
        b.convertedFollowers - a.convertedFollowers ||
        b.totalDms - a.totalDms
    )
    .slice(0, 10);

  return NextResponse.json({
    success: true,
    data: {
      logs,
      summary: {
        convertedFromDm,
        alreadyFollowing,
        notFollowing,
        unknown,
        totalSent,
        totalClicks,
        conversionRate,
      },
      topReels,
      campaigns,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
}

export async function PATCH(request: NextRequest) {
  const workspaceId = await getCurrentWorkspaceId();
  if (!workspaceId) {
    return NextResponse.json(
      { success: false, error: "Unauthorized" },
      { status: 401 }
    );
  }

  const body = (await request.json().catch(() => null)) as {
    id?: string;
    crmStatus?: string;
  } | null;

  if (
    !body?.id ||
    !body.crmStatus ||
    !Object.values(CrmStatus).includes(body.crmStatus as CrmStatus)
  ) {
    return NextResponse.json(
      { success: false, error: "Invalid CRM status update" },
      { status: 400 }
    );
  }

  const existing = await prisma.dmLog.findFirst({
    where: { id: body.id, workspaceId },
    select: { id: true, automationId: true, commenterId: true },
  });
  if (!existing) {
    return NextResponse.json(
      { success: false, error: "Log not found" },
      { status: 404 }
    );
  }

  await prisma.dmLog.updateMany({
    where: {
      workspaceId,
      automationId: existing.automationId,
      commenterId: existing.commenterId,
    },
    data: { crmStatus: body.crmStatus as CrmStatus },
  });

  return NextResponse.json({ success: true });
}

import { NextRequest, NextResponse } from "next/server";
import { sendDailySummaryEmail } from "@/lib/reports/daily-summary";
import { getCurrentWorkspaceContext } from "@/lib/workspace-access";

export async function POST(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const cronSecret = process.env.CRON_SECRET;
  const isCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  let workspaceId: string | undefined;
  if (!isCron) {
    const context = await getCurrentWorkspaceContext();
    if (!context) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    workspaceId = context.workspaceId;
  }

  try {
    const force = request.nextUrl.searchParams.get("force") === "1" || !isCron;
    const result = await sendDailySummaryEmail({ force, workspaceId });
    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to send summary";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

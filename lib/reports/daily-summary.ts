import { prisma } from "@/lib/db/client";
import { getRedisConnection } from "@/lib/queue/client";

const TIMEZONE = "Europe/Istanbul";

function getIstanbulDateParts(now = new Date()) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = Object.fromEntries(
    formatter.formatToParts(now).map((p) => [p.type, p.value])
  );
  return {
    dateKey: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
    minute: Number(parts.minute),
  };
}

function getIstanbulDayRange(now = new Date()) {
  // Europe/Istanbul is permanently UTC+3 (no DST since 2016).
  const { dateKey } = getIstanbulDateParts(now);
  const start = new Date(`${dateKey}T00:00:00+03:00`);
  const end = new Date(`${dateKey}T23:59:59.999+03:00`);
  return { dateKey, start, end };
}

export async function sendDailySummaryEmail(options?: {
  force?: boolean;
  workspaceId?: string;
}): Promise<{ sent: boolean; reason?: string; dateKey: string; totalSent?: number; totalClicks?: number }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "OpenReply <onboarding@resend.dev>";
  const recipients = (process.env.DAILY_SUMMARY_EMAILS || process.env.ALLOWED_EMAILS || "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);

  const { dateKey, start, end } = getIstanbulDayRange();

  if (!apiKey || recipients.length === 0) {
    return { sent: false, reason: "Missing RESEND_API_KEY or recipient email", dateKey };
  }

  const redis = getRedisConnection();
  const dedupKey = `openreply:daily-summary:${options?.workspaceId ?? "all"}:${dateKey}`;

  if (!options?.force) {
    const claimed = await redis.set(dedupKey, new Date().toISOString(), "EX", 48 * 3600, "NX");
    if (!claimed) {
      return { sent: false, reason: "Already sent today", dateKey };
    }
  }

  const whereWorkspace = options?.workspaceId ? { workspaceId: options.workspaceId } : {};

  const [automations, logs, clicks] = await Promise.all([
    prisma.automation.findMany({
      where: whereWorkspace,
      select: {
        id: true,
        name: true,
        isActive: true,
        instagramAccount: { select: { username: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.dmLog.findMany({
      where: {
        ...whereWorkspace,
        createdAt: { gte: start, lte: end },
      },
      select: { automationId: true, status: true, followState: true, commenterId: true },
    }),
    prisma.linkClick.findMany({
      where: {
        ...whereWorkspace,
        createdAt: { gte: start, lte: end },
      },
      select: { automationId: true },
    }),
  ]);

  let totalSent = 0;
  let totalSkipped = 0;
  let totalFailed = 0;
  const convertedUsers = new Set<string>();
  const totalClicks = clicks.length;

  const byCampaign = new Map<string, { sent: number; skipped: number; failed: number; clicks: number }>();
  for (const a of automations) {
    byCampaign.set(a.id, { sent: 0, skipped: 0, failed: 0, clicks: 0 });
  }

  for (const log of logs) {
    if (log.followState === "CONVERTED_FROM_DM") {
      convertedUsers.add(log.commenterId);
    }
    const row = byCampaign.get(log.automationId) ?? { sent: 0, skipped: 0, failed: 0, clicks: 0 };
    if (log.status === "SENT") {
      row.sent += 1;
      totalSent += 1;
    } else if (log.status === "FAILED") {
      row.failed += 1;
      totalFailed += 1;
    } else {
      row.skipped += 1;
      totalSkipped += 1;
    }
    byCampaign.set(log.automationId, row);
  }

  for (const click of clicks) {
    const row = byCampaign.get(click.automationId);
    if (row) row.clicks += 1;
  }

  const rowsHtml = automations
    .map((a) => {
      const s = byCampaign.get(a.id) ?? { sent: 0, skipped: 0, failed: 0, clicks: 0 };
      if (!a.isActive && s.sent === 0 && s.clicks === 0 && s.failed === 0) return "";
      const safeName = a.name.replace(/[<>&"]/g, (c) =>
        ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" }[c] ?? c)
      );
      const safeUser = a.instagramAccount.username.replace(/[<>&"]/g, "");
      return `<tr>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;"><strong>${safeName}</strong><br/><span style="color:#666;font-size:12px;">@${safeUser}</span></td>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:center;"><strong>${s.sent}</strong></td>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:center;">${s.clicks}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:center;color:#666;">${s.skipped}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #eee;text-align:center;color:${s.failed > 0 ? "#dc2626" : "#666"};">${s.failed}</td>
      </tr>`;
    })
    .filter(Boolean)
    .join("");

  const dashboardUrl = process.env.NEXTAUTH_URL || "https://openreply-mu-five.vercel.app";
  const subject = `📊 OpenReply Günlük Özet (${dateKey}) — ${totalSent} DM, ${totalClicks} Tıklama`;
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111;">
      <h2 style="margin:0 0 6px;">📊 Günlük Otomasyon Özeti</h2>
      <p style="margin:0 0 20px;color:#555;font-size:14px;">Tarih: <strong>${dateKey}</strong> (İstanbul Saati)</p>
      <div style="display:flex;gap:12px;margin-bottom:20px;">
        <div style="flex:1;background:#f4f4f5;border-radius:8px;padding:12px;text-align:center;">
          <div style="font-size:24px;font-weight:700;">${totalSent}</div>
          <div style="font-size:12px;color:#555;">Gönderilen DM</div>
        </div>
        <div style="flex:1;background:#ecfdf5;border-radius:8px;padding:12px;text-align:center;">
          <div style="font-size:24px;font-weight:700;color:#059669;">+${convertedUsers.size}</div>
          <div style="font-size:12px;color:#065f46;">DM'den Yeni Takipçi</div>
        </div>
        <div style="flex:1;background:#f4f4f5;border-radius:8px;padding:12px;text-align:center;">
          <div style="font-size:24px;font-weight:700;">${totalClicks}</div>
          <div style="font-size:12px;color:#555;">WhatsApp / Link Tıklama</div>
        </div>
      </div>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:20px;">
        <thead>
          <tr style="background:#fafafa;text-align:left;">
            <th style="padding:8px 10px;border-bottom:2px solid #e4e4e7;">Kampanya</th>
            <th style="padding:8px 10px;border-bottom:2px solid #e4e4e7;text-align:center;">DM</th>
            <th style="padding:8px 10px;border-bottom:2px solid #e4e4e7;text-align:center;">Tıklama</th>
            <th style="padding:8px 10px;border-bottom:2px solid #e4e4e7;text-align:center;">Atlanan</th>
            <th style="padding:8px 10px;border-bottom:2px solid #e4e4e7;text-align:center;">Hata</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml || '<tr><td colspan="5" style="padding:12px;text-align:center;color:#666;">Bugün aktif kampanya hareketi olmadı.</td></tr>'}
        </tbody>
      </table>
      <p style="font-size:13px;">
        <a href="${dashboardUrl}/dashboard" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:10px 16px;border-radius:6px;">Paneli Aç</a>
      </p>
    </div>
  `;

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: recipients,
      subject,
      html,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    if (!options?.force) {
      await redis.del(dedupKey).catch(() => {});
    }
    throw new Error(`Resend API error (${response.status}): ${errText}`);
  }

  return { sent: true, dateKey, totalSent, totalClicks };
}

export async function maybeSendScheduledDailySummary() {
  const { hour, minute } = getIstanbulDateParts();
  // Fire once per day at 23:00-23:05 Europe/Istanbul.
  if (hour === 23 && minute >= 0 && minute <= 5) {
    const result = await sendDailySummaryEmail();
    if (result.sent) {
      console.log(
        `[Daily Summary] Sent ${result.dateKey} report (${result.totalSent} DMs, ${result.totalClicks} clicks)`
      );
    }
  }
}

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/client";
import { getCurrentWorkspaceContext } from "@/lib/workspace-access";
import {
  findBlockedCommentTerm,
  matchKeywords,
} from "@/lib/utils/keyword-matcher";
import {
  pickAbVariant,
  renderMessageWithTracking,
  renderMessageWithoutLink,
} from "@/lib/tracking/message";

const simulateSchema = z.object({
  automationId: z.string().min(1),
  username: z.string().min(1).max(64),
  commentText: z.string().min(1).max(500),
  isFollowing: z.boolean().optional().default(false),
});

export async function POST(request: NextRequest) {
  const context = await getCurrentWorkspaceContext();
  if (!context) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = simulateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Invalid input" }, { status: 400 });
  }

  const { automationId, commentText, isFollowing } = parsed.data;
  const username = parsed.data.username.replace(/^@+/, "").trim() || "musteri";

  const automation = await prisma.automation.findFirst({
    where: { id: automationId, workspaceId: context.workspaceId },
    include: { trackedLinks: { orderBy: { position: "asc" } } },
  });

  if (!automation) {
    return NextResponse.json({ success: false, error: "Campaign not found" }, { status: 404 });
  }

  const steps: Array<{
    stage: string;
    status: "ok" | "blocked" | "info";
    title: string;
    body?: string;
    buttons?: string[];
  }> = [];

  // 1. Keyword match check
  const match = automation.matchAnyWord
    ? { matched: true, matchedKeyword: "(herhangi bir kelime)" }
    : matchKeywords(commentText, automation.keywords, automation.wholeWordMatch);

  if (!match.matched) {
    steps.push({
      stage: "keyword",
      status: "blocked",
      title: "Kelime Eşleşmedi",
      body: `Bu yorum kampanyanın anahtar kelimeleriyle (${automation.keywords.join(", ")}) eşleşmedi. Hiçbir mesaj gitmez.`,
    });
    return NextResponse.json({ success: true, data: { steps } });
  }

  steps.push({
    stage: "keyword",
    status: "ok",
    title: `Kelime Eşleşti: "${match.matchedKeyword}"`,
  });

  // 2. Negative/spam blacklist check
  const blockedTerm = findBlockedCommentTerm(commentText);
  if (blockedTerm) {
    steps.push({
      stage: "blacklist",
      status: "blocked",
      title: `🚫 Kara Liste Engelledi: "${blockedTerm}"`,
      body: "Olumsuz/spam kelime tespit edildiği için ne yorum yanıtı ne de DM gönderilir.",
    });
    return NextResponse.json({ success: true, data: { steps } });
  }

  // 3. Human delay notice
  if (automation.humanDelayEnabled) {
    steps.push({
      stage: "delay",
      status: "info",
      title: "🐢 Organik İnsan Gecikmesi Aktif",
      body: "Gerçek yayında yanıt 10–35 saniye rastgele bekleme sonrası gönderilir.",
    });
  }

  // 4. Public comment reply preview
  const replyPool =
    automation.publicReplyMessages.length > 0
      ? automation.publicReplyMessages
      : automation.publicReplyMessage
        ? [automation.publicReplyMessage]
        : [];
  if (automation.publicReplyEnabled && replyPool.length > 0) {
    const sampleReply = renderMessageWithoutLink({
      message: replyPool[0],
      commenterName: username,
    });
    steps.push({
      stage: "publicReply",
      status: "ok",
      title: `💬 Gönderi Altı Yorum Yanıtı (${replyPool.length} çeşitten 1'i)`,
      body: sampleReply,
    });
  }

  // 5. 3-button interactive menu
  const menuButtons = Array.isArray(automation.menuButtons)
    ? (automation.menuButtons as Array<{ title?: string }>)
        .map((b) => b.title)
        .filter((t): t is string => Boolean(t))
    : [];

  if (menuButtons.length > 0) {
    steps.push({
      stage: "menu",
      status: "ok",
      title: "🎯 3 Butonlu İnteraktif Menü DM'i",
      body: renderMessageWithoutLink({
        message: automation.dmMessage,
        commenterName: username,
      }),
      buttons: menuButtons,
    });
    return NextResponse.json({ success: true, data: { steps } });
  }

  // 6. Opening DM
  if (automation.openingDmEnabled && automation.openingDmMessage) {
    steps.push({
      stage: "opening",
      status: "ok",
      title: "👋 Karşılama (Açılış) DM'i",
      body: renderMessageWithoutLink({
        message: automation.openingDmMessage,
        commenterName: username,
      }),
      buttons: [automation.openingDmButtonLabel || "Devam Et"],
    });
  }

  // 7. Follow Gate
  if (automation.requireFollow && !isFollowing) {
    steps.push({
      stage: "followGate",
      status: "info",
      title: "🔒 Takip Şartı Devrede (Kullanıcı Takip Etmiyor)",
      body: renderMessageWithoutLink({
        message:
          automation.followPromptMessage ||
          "Önce hesabımızı takip edip aşağıdaki butona dokunmanız gerekiyor.",
        commenterName: username,
      }),
      buttons: [automation.followPromptButtonLabel || "Takip Ediyorum"],
    });
  }

  // 8. Final Reveal DM (+ A/B variant)
  const ab = pickAbVariant(automation.dmMessage, automation.dmMessageB, username);
  const hasAb = Boolean(automation.dmMessageB?.trim());
  const finalBody =
    automation.trackedLinks.length > 0
      ? renderMessageWithoutLink({
          message: ab.message,
          commenterName: username,
        })
      : renderMessageWithTracking({
          message: ab.message,
          commenterName: username,
          trackedLinks: [],
        });

  steps.push({
    stage: "reveal",
    status: "ok",
    title: hasAb
      ? `📩 Ana DM (${isFollowing || !automation.requireFollow ? "Hemen Gider" : "Takip Edince Gider"}) — A/B Varyant ${ab.variant}`
      : `📩 Ana DM (${isFollowing || !automation.requireFollow ? "Hemen Gider" : "Takip Edince Gider"})`,
    body: finalBody,
    buttons:
      automation.trackedLinks.length > 0
        ? automation.trackedLinks.map(
            (l, i) =>
              (i === 0 ? automation.linkButtonLabel : l.label) ||
              l.label ||
              "Linki Aç"
          )
        : undefined,
  });

  // 9. Follow-up DM
  if (automation.followUpEnabled && automation.followUpMessage) {
    steps.push({
      stage: "followUp",
      status: "info",
      title: `⏰ +${automation.followUpDelayMinutes} Dakika Sonra Hatırlatma DM'i`,
      body: renderMessageWithoutLink({
        message: automation.followUpMessage,
        commenterName: username,
      }),
    });
  }

  return NextResponse.json({ success: true, data: { steps } });
}

export interface MessageTrackedLink {
  slug: string;
  destinationUrl: string;
}

const URL_PATTERN = /https?:\/\/[^\s<>"')\]]+/i;

function trimTrailingPunctuation(url: string) {
  return url.replace(/[.,!?;:]+$/, "");
}

export function extractFirstUrl(message: string): string | null {
  const match = message.match(URL_PATTERN);
  if (!match) return null;

  try {
    const url = trimTrailingPunctuation(match[0]);
    return new URL(url).toString();
  } catch {
    return null;
  }
}

export function replaceUrlWithTrackedPlaceholder(
  message: string,
  destinationUrl: string | null | undefined
) {
  if (!destinationUrl) return message;
  if (message.includes(destinationUrl)) {
    return message.replace(destinationUrl, "{link}");
  }

  const withoutTrailingSlash = destinationUrl.replace(/\/$/, "");
  return message.replace(withoutTrailingSlash, "{link}");
}

const TR_WEEKDAYS: Record<string, string> = {
  Mon: "Pazartesi",
  Tue: "Salı",
  Wed: "Çarşamba",
  Thu: "Perşembe",
  Fri: "Cuma",
  Sat: "Cumartesi",
  Sun: "Pazar",
};

function getIstanbulContext(now = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Istanbul",
      hour: "2-digit",
      hour12: false,
    }).format(now)
  );
  const weekdayShort = new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Istanbul",
    weekday: "short",
  }).format(now);

  const saatSelami =
    hour >= 5 && hour < 12
      ? "Günaydın"
      : hour >= 12 && hour < 18
        ? "İyi günler"
        : hour >= 18 && hour < 23
          ? "İyi akşamlar"
          : "İyi geceler";

  const isShowTime = hour >= 21 || hour === 0;
  const gosteriDurumu = isShowTime
    ? "🔴 Şu an canlı gösteri saatindeyiz! Bu geceye yer ayırtmak için hemen WhatsApp'tan yazabilirsiniz"
    : "Bu akşam 21.00–01.00 programımız için şimdiden yerinizi ayırtabilirsiniz";

  const gun = TR_WEEKDAYS[weekdayShort] ?? weekdayShort;

  return { saatSelami, gosteriDurumu, gun };
}

export function applyDynamicVariables(
  message: string,
  commenterName?: string | null,
  now = new Date()
): string {
  const { saatSelami, gosteriDurumu, gun } = getIstanbulContext(now);
  return message
    .replace(/\{username\}/gi, commenterName ?? "there")
    .replace(/\{saat_selami\}/gi, saatSelami)
    .replace(/\{gosteri_durumu\}/gi, gosteriDurumu)
    .replace(/\{gun\}/gi, gun);
}

/**
 * Deterministic 50/50 A/B split per user so the same customer always sees the
 * same variant if a retry runs, while traffic splits evenly across A and B.
 */
export function pickAbVariant(
  dmMessage: string,
  dmMessageB: string | null | undefined,
  userId: string
): { variant: "A" | "B"; message: string } {
  const alt = dmMessageB?.trim();
  if (!alt) return { variant: "A", message: dmMessage };
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }
  return hash % 2 === 1
    ? { variant: "B", message: alt }
    : { variant: "A", message: dmMessage };
}

/**
 * Personalize {username} + dynamic variables and strip the {link} token — used
 * when the link is delivered as a separate button rather than inline text.
 */
export function renderMessageWithoutLink({
  message,
  commenterName,
}: {
  message: string;
  commenterName?: string | null;
}) {
  return applyDynamicVariables(message, commenterName)
    .replace(/\s*\{link\}\s*/gi, " ")
    .trim();
}

export function buildTrackedUrl(
  slug: string,
  baseUrl?: string,
  recipientToken?: string
) {
  const resolvedBaseUrl =
    baseUrl ??
    (typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXTAUTH_URL ?? "http://localhost:3000");

  const url = `${resolvedBaseUrl.replace(/\/$/, "")}/r/${slug}`;
  return recipientToken ? `${url}?r=${recipientToken}` : url;
}

export function renderMessageWithTracking({
  message,
  commenterName,
  trackedLinks,
  baseUrl,
  recipientToken,
}: {
  message: string;
  commenterName?: string | null;
  trackedLinks?: MessageTrackedLink[];
  baseUrl?: string;
  recipientToken?: string;
}) {
  let rendered = applyDynamicVariables(message, commenterName);
  const primaryLink = trackedLinks?.[0];

  if (!primaryLink) return rendered;

  const trackedUrl = buildTrackedUrl(primaryLink.slug, baseUrl, recipientToken);

  if (/\{link\}/i.test(rendered)) {
    return rendered.replace(/\{link\}/gi, trackedUrl);
  }

  if (rendered.includes(primaryLink.destinationUrl)) {
    rendered = rendered.replaceAll(primaryLink.destinationUrl, trackedUrl);
  } else {
    const withoutTrailingSlash = primaryLink.destinationUrl.replace(/\/$/, "");
    rendered = rendered.replaceAll(withoutTrailingSlash, trackedUrl);
  }

  return rendered;
}

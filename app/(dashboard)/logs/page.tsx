"use client";

/**
 * DM Logs & Follower Funnel Page
 *
 * Shows follower conversion summary cards, Reel-by-Reel leaderboard,
 * rich follow/campaign/date/search filters, and paginated DM logs.
 */

import { useI18n } from "@/lib/i18n/provider";
import { useEffect, useState, useCallback } from "react";
import AccountSelect, { type AccountOption } from "@/components/account-select";
import {
  ACTIVE_ACCOUNT_EVENT,
  ACTIVE_ACCOUNT_STORAGE_KEY,
} from "@/components/sidebar";
import StatusBadge from "@/components/status-badge";

type FollowStateValue =
  | "ALL"
  | "CONVERTED_FROM_DM"
  | "ALREADY_FOLLOWING"
  | "NOT_FOLLOWING"
  | "UNKNOWN";

type CrmStatusValue = "NEW" | "CONTACTED" | "ORDERED" | "CANCELLED";

interface DmLog {
  id: string;
  commenterId: string;
  commenterName: string | null;
  commentText: string;
  mediaId: string | null;
  status: string;
  followState: Exclude<FollowStateValue, "ALL">;
  crmStatus: CrmStatusValue;
  errorMessage: string | null;
  createdAt: string;
  automation: { name: string; keywords: string[]; postUrl?: string | null };
  instagramAccount: { username: string };
}

interface SummaryStats {
  convertedFromDm: number;
  alreadyFollowing: number;
  notFollowing: number;
  unknown: number;
  totalSent: number;
  totalClicks: number;
  conversionRate: number;
}

interface TopReel {
  mediaId: string;
  postUrl: string | null;
  totalDms: number;
  convertedFollowers: number;
  alreadyFollowing: number;
  notFollowing: number;
  campaigns: string[];
  lastActivityAt: string;
}

interface CampaignOption {
  id: string;
  name: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

const STATUS_FILTERS = [
  "ALL",
  "SENT",
  "FAILED",
  "PENDING",
  "SKIPPED_RATE_LIMIT",
  "SKIPPED_PLAN_LIMIT",
  "SKIPPED_DEDUP",
];

const FOLLOW_FILTERS: Array<{ value: FollowStateValue; label: string }> = [
  { value: "ALL", label: "Tümü" },
  { value: "CONVERTED_FROM_DM", label: "🎉 DM'den Yeni Takip" },
  { value: "ALREADY_FOLLOWING", label: "✅ Zaten Takip Eden" },
  { value: "NOT_FOLLOWING", label: "⏳ Takip Etmeyen" },
];

const RANGE_OPTIONS = [
  { value: "all", label: "Tüm Zamanlar" },
  { value: "today", label: "Bugün" },
  { value: "7d", label: "Son 7 Gün" },
  { value: "30d", label: "Son 30 Gün" },
];

function FollowBadge({ state }: { state: DmLog["followState"] }) {
  if (state === "CONVERTED_FROM_DM") {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-500">
        🎉 DM&apos;den Takip Etti
      </span>
    );
  }
  if (state === "ALREADY_FOLLOWING") {
    return (
      <span className="inline-flex items-center rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs font-medium text-sky-500">
        ✅ Takip Ediyor
      </span>
    );
  }
  if (state === "NOT_FOLLOWING") {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-500">
        ⏳ Takip Etmiyor
      </span>
    );
  }
  return <span className="text-xs text-muted">—</span>;
}

export default function LogsPage() {
  const { t, label, locale } = useI18n();
  const [logs, setLogs] = useState<DmLog[]>([]);
  const [summary, setSummary] = useState<SummaryStats>({
    convertedFromDm: 0,
    alreadyFollowing: 0,
    notFollowing: 0,
    unknown: 0,
    totalSent: 0,
    totalClicks: 0,
    conversionRate: 0,
  });
  const [topReels, setTopReels] = useState<TopReel[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignOption[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState("ALL");
  const [followFilter, setFollowFilter] = useState<FollowStateValue>("ALL");
  const [automationId, setAutomationId] = useState("all");
  const [range, setRange] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState("all");
  const [page, setPage] = useState(1);

  const fetchLogs = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "20",
        range,
      });
      if (statusFilter !== "ALL") params.set("status", statusFilter);
      if (followFilter !== "ALL") params.set("followState", followFilter);
      if (automationId !== "all") params.set("automationId", automationId);
      if (searchQuery) params.set("q", searchQuery);
      if (selectedAccountId !== "all") {
        params.set("instagramAccountId", selectedAccountId);
      }

      const res = await fetch(`/api/logs?${params}`, { cache: "no-store" });
      const data = await res.json();
      if (data.success) {
        setLogs(data.data.logs);
        setPagination(data.data.pagination);
        if (data.data.summary) setSummary(data.data.summary);
        if (data.data.topReels) setTopReels(data.data.topReels);
        if (data.data.campaigns) setCampaigns(data.data.campaigns);
      }
    } catch (err) {
      console.error("Failed to fetch logs:", err);
    } finally {
      setLoading(false);
    }
  }, [
    page,
    statusFilter,
    followFilter,
    automationId,
    range,
    searchQuery,
    selectedAccountId,
  ]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ACTIVE_ACCOUNT_STORAGE_KEY);
      if (saved) setSelectedAccountId(saved);
    } catch {
      // ignore
    }
    const onAccountChange = (ev: Event) => {
      const detail = (ev as CustomEvent<string>).detail;
      if (detail) {
        setSelectedAccountId(detail);
        setPage(1);
      }
    };
    window.addEventListener(ACTIVE_ACCOUNT_EVENT, onAccountChange);

    fetch("/api/dashboard/stats")
      .then((res) => res.json())
      .then((payload) => {
        if (payload.success) setAccounts(payload.data.instagramAccounts ?? []);
      })
      .catch(console.error);

    return () => {
      window.removeEventListener(ACTIVE_ACCOUNT_EVENT, onAccountChange);
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchLogs();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchLogs]);

  // Debounce search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  function handleFilterChange(status: string) {
    setLoading(true);
    setStatusFilter(status);
    setPage(1);
  }

  function handleFollowFilterChange(state: FollowStateValue) {
    setLoading(true);
    setFollowFilter(state);
    setPage(1);
  }

  function handleAccountChange(accountId: string) {
    setLoading(true);
    setSelectedAccountId(accountId);
    setPage(1);
  }

  async function handleCrmChange(logId: string, nextStatus: CrmStatusValue) {
    setLogs((prev) =>
      prev.map((row) =>
        row.id === logId ? { ...row, crmStatus: nextStatus } : row
      )
    );
    try {
      await fetch("/api/logs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: logId, crmStatus: nextStatus }),
      });
    } catch (err) {
      console.error("Failed to update CRM status:", err);
    }
  }

  function exportCsv() {
    const headers = [
      "Kullanıcı Adı",
      "Yorum",
      "Kampanya",
      "Takip Durumu",
      "Sipariş (CRM)",
      "Durum",
      "Tarih",
    ];
    const followLabels: Record<DmLog["followState"], string> = {
      CONVERTED_FROM_DM: "DM'den Takip Etti",
      ALREADY_FOLLOWING: "Takip Ediyor",
      NOT_FOLLOWING: "Takip Etmiyor",
      UNKNOWN: "-",
    };
    const crmLabels: Record<CrmStatusValue, string> = {
      NEW: "Yeni",
      CONTACTED: "Görüşülüyor",
      ORDERED: "Sipariş Verdi",
      CANCELLED: "İptal",
    };
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = logs.map((l) => [
      `@${l.commenterName ?? l.commenterId}`,
      l.commentText,
      l.automation.name,
      followLabels[l.followState] ?? "-",
      crmLabels[l.crmStatus ?? "NEW"] ?? "Yeni",
      l.status,
      new Date(l.createdAt).toLocaleString("tr-TR"),
    ]);
    const csv =
      "\uFEFF" +
      [headers, ...rows].map((r) => r.map(esc).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `openreply-musteriler-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* Follower Funnel Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => handleFollowFilterChange("CONVERTED_FROM_DM")}
          className={`panel rounded-lg border p-4 text-left transition-colors ${
            followFilter === "CONVERTED_FROM_DM"
              ? "border-emerald-500/60 bg-emerald-500/5"
              : "border-border hover:border-border-hover"
          }`}
        >
          <div className="text-xs text-muted">🎉 DM&apos;den Kazanılan Takipçi</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-500">
              +{summary.convertedFromDm}
            </span>
            <span className="text-xs text-muted">
              (%{summary.conversionRate} dönüşüm)
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleFollowFilterChange("ALREADY_FOLLOWING")}
          className={`panel rounded-lg border p-4 text-left transition-colors ${
            followFilter === "ALREADY_FOLLOWING"
              ? "border-sky-500/60 bg-sky-500/5"
              : "border-border hover:border-border-hover"
          }`}
        >
          <div className="text-xs text-muted">✅ Zaten Takip Edenler</div>
          <div className="mt-1 text-2xl font-bold text-sky-500">
            {summary.alreadyFollowing}
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleFollowFilterChange("NOT_FOLLOWING")}
          className={`panel rounded-lg border p-4 text-left transition-colors ${
            followFilter === "NOT_FOLLOWING"
              ? "border-amber-500/60 bg-amber-500/5"
              : "border-border hover:border-border-hover"
          }`}
        >
          <div className="text-xs text-muted">⏳ Takip Etmeyenler</div>
          <div className="mt-1 text-2xl font-bold text-amber-500">
            {summary.notFollowing}
          </div>
        </button>

        <div className="panel rounded-lg border border-border p-4">
          <div className="text-xs text-muted">💬 WhatsApp / Link Tıklama</div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-foreground">
              {summary.totalClicks}
            </span>
            <span className="text-xs text-muted">
              / {summary.totalSent} DM
            </span>
          </div>
        </div>
      </div>

      {/* Reel-by-Reel Leaderboard */}
      {topReels.length > 0 && (
        <div className="panel rounded-lg border border-border p-4 sm:p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">
                🎯 Reel Bazlı Kazanan Video Sıralaması
              </h2>
              <p className="text-xs text-muted">
                Hangi Reels videosunun daha çok müşteri ve yeni takipçi getirdiğini
                karşılaştırın.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-xs">
              <thead>
                <tr className="border-b border-border text-left text-muted">
                  <th className="py-2 pr-3 font-medium">#</th>
                  <th className="py-2 pr-3 font-medium">Reel / Gönderi</th>
                  <th className="py-2 pr-3 font-medium">Kampanya</th>
                  <th className="py-2 px-3 text-center font-medium">Gönderilen DM</th>
                  <th className="py-2 px-3 text-center font-medium">🎉 Yeni Takipçi</th>
                  <th className="py-2 px-3 text-center font-medium">⏳ Takip Etmeyen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {topReels.map((reel, idx) => (
                  <tr key={reel.mediaId} className="hover:bg-surface-hover/40">
                    <td className="py-2.5 pr-3 font-semibold text-foreground">
                      {idx + 1}
                    </td>
                    <td className="py-2.5 pr-3">
                      {reel.postUrl ? (
                        <a
                          href={reel.postUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-accent hover:underline"
                        >
                          Reel #{reel.mediaId.slice(-6)} ↗
                        </a>
                      ) : (
                        <span className="font-mono text-foreground">
                          Reel #{reel.mediaId.slice(-8)}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3 text-muted">
                      {reel.campaigns.join(", ")}
                    </td>
                    <td className="py-2.5 px-3 text-center font-semibold text-foreground">
                      {reel.totalDms}
                    </td>
                    <td className="py-2.5 px-3 text-center font-semibold text-emerald-500">
                      +{reel.convertedFollowers}
                    </td>
                    <td className="py-2.5 px-3 text-center text-amber-500">
                      {reel.notFollowing}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Rich Filter Bar */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {FOLLOW_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => handleFollowFilterChange(f.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                followFilter === f.value
                  ? "bg-accent text-white"
                  : "bg-surface text-muted border border-border hover:text-foreground"
              }`}
            >
              {f.label}
            </button>
          ))}

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <select
              value={range}
              onChange={(e) => {
                setLoading(true);
                setRange(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground"
            >
              {RANGE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>

            <select
              value={automationId}
              onChange={(e) => {
                setLoading(true);
                setAutomationId(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-foreground"
            >
              <option value="all">Tüm Kampanyalar</option>
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="@kullaniciadi veya yorum ara..."
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
            />

            <button
              type="button"
              onClick={exportCsv}
              disabled={logs.length === 0}
              className="rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-hover disabled:opacity-40"
            >
              📥 Excel / CSV İndir
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                onClick={() => handleFilterChange(status)}
                className={`
                  px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                  ${
                    statusFilter === status
                      ? "bg-accent/15 text-accent border border-accent/20"
                      : "bg-surface text-muted border border-border hover:border-border-hover hover:text-foreground"
                  }
                `}
              >
                {label(status)}
              </button>
            ))}
          </div>
          {accounts.length > 1 && (
            <AccountSelect
              accounts={accounts}
              value={selectedAccountId}
              onChange={handleAccountChange}
            />
          )}
        </div>
      </div>

      {/* Table */}
      <div className="panel rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-4 py-4 text-xs font-semibold text-muted uppercase tracking-wider sm:px-6">{t("Commenter")}</th>
                <th className="px-4 py-4 text-xs font-semibold text-muted uppercase tracking-wider sm:px-6">{t("Comment")}</th>
                <th className="px-4 py-4 text-xs font-semibold text-muted uppercase tracking-wider sm:px-6">{t("Campaign")}</th>
                <th className="px-4 py-4 text-xs font-semibold text-muted uppercase tracking-wider sm:px-6">Takip Durumu</th>
                <th className="px-4 py-4 text-xs font-semibold text-muted uppercase tracking-wider sm:px-6">Sipariş (CRM)</th>
                <th className="px-4 py-4 text-xs font-semibold text-muted uppercase tracking-wider sm:px-6">{t("Status")}</th>
                <th className="px-4 py-4 text-xs font-semibold text-muted uppercase tracking-wider sm:px-6">{t("Time")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading && (
                <>
                  {[...Array(5)].map((_, i) => (
                    <tr key={i}>
                      <td colSpan={7} className="px-4 py-4 sm:px-6">
                        <div className="h-4 bg-surface-hover rounded" />
                      </td>
                    </tr>
                  ))}
                </>
              )}
              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-muted sm:px-6">
                    {t("No logs found")}
                  </td>
                </tr>
              )}
              {!loading &&
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-hover/50 transition-colors">
                    <td className="px-4 py-4 sm:px-6">
                      <span className="font-medium text-foreground">
                        @{log.commenterName ?? log.commenterId.slice(0, 8)}
                      </span>
                    </td>
                    <td className="px-4 py-4 max-w-[200px] sm:px-6">
                      <span className="text-muted truncate block">{log.commentText}</span>
                    </td>
                    <td className="px-4 py-4 sm:px-6">
                      <span className="text-muted">{log.automation.name}</span>
                    </td>
                    <td className="px-4 py-4 sm:px-6">
                      <FollowBadge state={log.followState} />
                    </td>
                    <td className="px-4 py-4 sm:px-6">
                      <select
                        value={log.crmStatus ?? "NEW"}
                        onChange={(e) =>
                          void handleCrmChange(
                            log.id,
                            e.target.value as CrmStatusValue
                          )
                        }
                        className="rounded border border-border bg-background px-2 py-1 text-xs text-foreground"
                      >
                        <option value="NEW">🆕 Yeni</option>
                        <option value="CONTACTED">💬 Görüşülüyor</option>
                        <option value="ORDERED">💰 Sipariş Verdi</option>
                        <option value="CANCELLED">❌ İptal</option>
                      </select>
                    </td>
                    <td className="px-4 py-4 sm:px-6">
                      <StatusBadge status={log.status} />
                    </td>
                    <td className="px-4 py-4 text-muted whitespace-nowrap sm:px-6">
                      {new Date(log.createdAt).toLocaleString(locale, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 border-t border-border sm:px-6">
            <p className="text-xs text-muted">
              {t("Showing {start}–{end} of {total}", {
                start: (pagination.page - 1) * pagination.limit + 1,
                end: Math.min(pagination.page * pagination.limit, pagination.total),
                total: pagination.total,
              })}
            </p>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => {
                  setLoading(true);
                  setPage(page - 1);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted border border-border hover:text-foreground hover:border-border-hover transition-all disabled:opacity-30 disabled:pointer-events-none"
              >
                {t("Previous")}
              </button>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => {
                  setLoading(true);
                  setPage(page + 1);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-muted border border-border hover:text-foreground hover:border-border-hover transition-all disabled:opacity-30 disabled:pointer-events-none"
              >
                {t("Next")}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

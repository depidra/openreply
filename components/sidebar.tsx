"use client";

/**
 * Sidebar Navigation
 *
 * Text-only nav with active state and workspace section.
 */

import LanguageSwitcher from "@/components/language-switcher";
import { useI18n } from "@/lib/i18n/provider";
import Link from "next/link";
import Image from "next/image";
import { zernioLink } from "@/lib/zernio-links";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navItems = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Overview", href: "/overview" },
  { label: "Inbox", href: "/inbox" },
  { label: "Campaigns", href: "/campaigns" },
  { label: "Şablonlarım", href: "/presets", rawLabel: true },
  { label: "DM Logs", href: "/logs" },
  { label: "Settings", href: "/settings" },
  { label: "API & MCP", href: "/integrations" },
  { label: "Diagnostics", href: "/diagnostics" },
] as const;

interface SidebarAccount {
  id: string;
  username: string;
}

export const ACTIVE_ACCOUNT_STORAGE_KEY = "openreply:active-account";
export const ACTIVE_ACCOUNT_EVENT = "openreply:account-change";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  workspaceName: string;
}

export default function Sidebar({
  isOpen,
  onClose,
  workspaceName,
}: SidebarProps) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [accounts, setAccounts] = useState<SidebarAccount[]>([]);
  const [activeAccountId, setActiveAccountId] = useState<string>("all");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(ACTIVE_ACCOUNT_STORAGE_KEY);
      if (saved) setActiveAccountId(saved);
    } catch {
      // ignore
    }
    fetch("/api/dashboard/stats")
      .then((res) => res.json())
      .then((payload) => {
        if (payload.success && Array.isArray(payload.data?.instagramAccounts)) {
          setAccounts(payload.data.instagramAccounts);
        }
      })
      .catch(() => {});
  }, []);

  function handleAccountSwitch(nextId: string) {
    setActiveAccountId(nextId);
    try {
      window.localStorage.setItem(ACTIVE_ACCOUNT_STORAGE_KEY, nextId);
      window.dispatchEvent(
        new CustomEvent(ACTIVE_ACCOUNT_EVENT, { detail: nextId })
      );
    } catch {
      // ignore
    }
  }

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed top-0 left-0 z-50 h-dvh w-64 max-w-[85vw] shrink-0 bg-surface border-r border-border flex flex-col
          transition-transform duration-200 ease-out
          lg:h-full lg:translate-x-0 lg:static lg:z-auto
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
        `}
      >
        {/* Same reason as the top bar: the drawer is full height, so the
            wordmark would otherwise land under the status bar. */}
        <div
          className="px-6 py-5 border-b border-border"
          style={{ paddingTop: "calc(1.25rem + env(safe-area-inset-top))" }}
        >
          <Link href="/dashboard" className="text-base font-semibold">
            OpenReply
          </Link>
          <div className="mt-3 space-y-1.5">
            <label className="block text-[11px] font-medium text-muted">
              Aktif Instagram Hesabı
            </label>
            <select
              value={activeAccountId}
              onChange={(e) => handleAccountSwitch(e.target.value)}
              className="w-full rounded-md border border-border bg-background px-2.5 py-1.5 text-xs text-foreground focus:border-accent focus:outline-none"
            >
              <option value="all">
                Tüm Hesaplar ({accounts.length})
              </option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  @{acc.username}
                </option>
              ))}
            </select>
            <Link
              href="/settings"
              onClick={onClose}
              className="inline-block text-[11px] text-accent hover:underline"
            >
              + Yeni Instagram Hesabı Bağla
            </Link>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");
            const displayLabel =
              item.href === "/presets" ? "Şablonlarım" : t(item.label);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                aria-current={isActive ? "page" : undefined}
                className={`
                  block px-3 py-2.5 rounded text-sm
                  ${
                    isActive
                      ? "bg-surface-hover text-foreground font-medium"
                      : "text-muted hover:text-foreground hover:bg-surface-hover"
                  }
                `}
              >
                {displayLabel}
              </Link>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-border">
          <div className="mb-4"><LanguageSwitcher /></div>
          <p className="text-sm text-foreground truncate">{workspaceName}</p>
          <p className="text-xs text-muted">{t("Self-hosted")}</p>
          <a
            href={zernioLink({ placement: "sidebar" })}
            target="_blank"
            rel="sponsored noopener noreferrer"
            className="mt-4 flex items-center gap-3 text-xs text-muted hover:text-foreground"
          >
            <span>{t("Supported by")}</span>
            <Image
              src="/brand/zernio-primary.svg"
              alt="Zernio"
              width={64}
              height={20}
              className="m-2"
            />
          </a>
        </div>
      </aside>
    </>
  );
}

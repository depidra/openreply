"use client";

import { useEffect, useState } from "react";

export default function TestAccountsCard() {
  const [usernames, setUsernames] = useState<string[]>([]);
  const [input, setInput] = useState("");
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/workspace/test-accounts", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && Array.isArray(d.data?.usernames)) {
          setUsernames(d.data.usernames);
        }
      })
      .catch(() => {});
  }, []);

  async function saveList(next: string[]) {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/workspace/test-accounts", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ usernames: next }),
      });
      const data = await res.json();
      if (data.success) {
        setUsernames(data.data.usernames);
        setNotice("✅ Kaydedildi.");
      }
    } finally {
      setSaving(false);
    }
  }

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const parts = input
      .split(/[,\s]+/)
      .map((s) => s.replace(/^@+/, "").trim().toLowerCase())
      .filter(Boolean);
    if (parts.length === 0) return;
    const next = Array.from(new Set([...usernames, ...parts]));
    setInput("");
    void saveList(next);
  }

  function handleRemove(u: string) {
    void saveList(usernames.filter((item) => item !== u));
  }

  async function handleClearLogs() {
    if (!confirm("Tüm DM kayıtları temizlensin mi? (Test için sıfırlar)")) return;
    setClearing(true);
    setNotice(null);
    try {
      const res = await fetch("/api/workspace/test-accounts", { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        setNotice(`🧹 ${data.data.deletedCount} kayıt temizlendi, hemen tekrar test edebilirsiniz.`);
      }
    } finally {
      setClearing(false);
    }
  }

  return (
    <section className="panel rounded p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            🧪 Test / Muaf Hesaplar (24 Saat Engele Takılmasın)
          </h2>
          <p className="text-xs text-muted mt-1">
            Buraya eklediğiniz Instagram kullanıcı adları 24 saatlik tekrar DM
            korumasına takılmaz; istediğiniz kadar peş peşe test yapabilirsiniz.
          </p>
        </div>
        <button
          type="button"
          onClick={handleClearLogs}
          disabled={clearing}
          className="rounded border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground hover:bg-surface-hover disabled:opacity-50"
        >
          {clearing ? "Temizleniyor..." : "🧹 Test Kayıtlarını Sıfırla"}
        </button>
      </div>

      <form onSubmit={handleAdd} className="flex flex-wrap gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="@kullaniciadi (virgülle birden fazla yazabilirsiniz)"
          className="flex-1 min-w-[220px] rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-accent focus:outline-none"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          + Ekle
        </button>
      </form>

      {usernames.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {usernames.map((u) => (
            <span
              key={u}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground"
            >
              @{u}
              <button
                type="button"
                onClick={() => handleRemove(u)}
                className="text-muted hover:text-error"
                aria-label={`${u} kaldır`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-xs text-muted">Henüz muaf hesap eklenmedi.</p>
      )}

      {notice && <p className="text-xs text-accent">{notice}</p>}
    </section>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

interface PresetItem {
  id: string;
  label: string;
  subtitle: string;
  campaignName: string;
  triggerScope: "any" | "specific" | "next";
  keywords: string;
  dmTriggerEnabled: boolean;
  publicReplyEnabled: boolean;
  publicReplyMessages: string[];
  openingDmEnabled: boolean;
  openingDmMessage: string;
  openingDmButtonLabel: string;
  requireFollow: boolean;
  followPromptMessage: string;
  followPromptButtonLabel: string;
  followUpEnabled: boolean;
  followUpMessage: string;
  followUpDelayMinutes: number;
  dmMessage: string;
  whatsappUrl: string;
  linkButtonLabel: string;
}

const EMPTY_FORM: Omit<PresetItem, "id"> = {
  label: "",
  subtitle: "",
  campaignName: "",
  triggerScope: "any",
  keywords: "",
  dmTriggerEnabled: true,
  publicReplyEnabled: true,
  publicReplyMessages: [
    "Merhaba @{username} ✨ Detayları DM kutunuza gönderdik!",
    "Selam @{username} 👋 Bilgileri DM'den ilettik ✨",
    "@{username} merhaba ✨ Mesaj isteklerinizi kontrol edebilirsiniz!",
  ],
  openingDmEnabled: true,
  openingDmMessage:
    "Merhaba {username} 👋 Fiyat listemizi görmek için aşağıdaki butona dokunmanız yeterli ✨",
  openingDmButtonLabel: "Fiyat Listesini Gör",
  requireFollow: true,
  followPromptMessage:
    "Merhaba {username} ✨ Önce hesabımızı takip edip aşağıdaki butona dokunmanız gerekiyor.",
  followPromptButtonLabel: "Takip Ediyorum",
  followUpEnabled: true,
  followUpMessage:
    "Merhaba {username} ✨ Aklınıza takılan bir soru veya istediğiniz tarih varsa buradan yazabilirsiniz!",
  followUpDelayMinutes: 45,
  dmMessage: "",
  whatsappUrl: "https://wa.me/905521737055",
  linkButtonLabel: "WhatsApp'tan Yazın",
};

export default function PresetsPage() {
  const [presets, setPresets] = useState<PresetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | "new" | null>(null);
  const [form, setForm] = useState<Omit<PresetItem, "id">>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summaryStatus, setSummaryStatus] = useState<string | null>(null);

  const loadPresets = useCallback(async () => {
    try {
      const res = await fetch("/api/presets", { cache: "no-store" });
      const data = await res.json();
      if (data.success) setPresets(data.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPresets();
  }, [loadPresets]);

  function startNew() {
    setError(null);
    setForm(EMPTY_FORM);
    setEditingId("new");
  }

  function startEdit(p: PresetItem) {
    setError(null);
    const { id: _id, ...rest } = p;
    setForm({
      ...rest,
      publicReplyMessages:
        rest.publicReplyMessages.length > 0 ? rest.publicReplyMessages : [""],
    });
    setEditingId(p.id);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        publicReplyMessages: form.publicReplyMessages
          .map((s) => s.trim())
          .filter(Boolean),
        followUpDelayMinutes: Number(form.followUpDelayMinutes) || 0,
      };
      const isNew = editingId === "new";
      const res = await fetch(
        isNew ? "/api/presets" : `/api/presets/${editingId}`,
        {
          method: isNew ? "POST" : "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Şablon kaydedilemedi.");
      } else {
        setEditingId(null);
        await loadPresets();
      }
    } catch {
      setError("Kaydederken bir hata oluştu.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Bu şablonu silmek istediğinize emin misiniz?")) return;
    await fetch(`/api/presets/${id}`, { method: "DELETE" });
    await loadPresets();
  }

  async function sendTestSummary() {
    setSummaryStatus("Gönderiliyor...");
    try {
      const res = await fetch("/api/cron/daily-summary?force=1", {
        method: "POST",
      });
      const data = await res.json();
      if (data.success && data.data?.sent) {
        setSummaryStatus(
          `✅ Günlük özet e-postası gönderildi (${data.data.totalSent} DM, ${data.data.totalClicks} tıklama).`
        );
      } else {
        setSummaryStatus(data.error || data.data?.reason || "Gönderilemedi.");
      }
    } catch {
      setSummaryStatus("E-posta gönderilirken hata oluştu.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Şablonlarım</h1>
          <p className="mt-1 text-sm text-muted">
            Kampanya oluştururken tek tıkla dolduran hazır şablonlarınızı buradan
            düzenleyin, yenisini ekleyin veya silin.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={sendTestSummary}
            className="rounded border border-border bg-surface px-3 py-2 text-xs font-medium text-foreground hover:bg-surface-hover"
          >
            📊 Günlük Özeti Şimdi Gönder (Test)
          </button>
          <button
            type="button"
            onClick={startNew}
            className="rounded bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            + Yeni Şablon
          </button>
        </div>
      </div>

      {summaryStatus && (
        <div className="rounded border border-border bg-surface px-4 py-2.5 text-xs text-foreground">
          {summaryStatus}
        </div>
      )}

      {editingId && (
        <form
          onSubmit={handleSave}
          className="panel space-y-4 rounded-lg border border-border bg-surface p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">
              {editingId === "new" ? "Yeni Şablon Oluştur" : "Şablonu Düzenle"}
            </h2>
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="text-xs text-muted hover:text-foreground"
            >
              İptal
            </button>
          </div>

          {error && (
            <div className="rounded border border-error/30 bg-error/10 p-3 text-xs text-error">
              {error}
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Şablon Başlığı *
              </label>
              <input
                required
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder="Örn: 🔴 Köprüde Lazer (Fiyat + Takip)"
                className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Varsayılan Kampanya Adı *
              </label>
              <input
                required
                value={form.campaignName}
                onChange={(e) =>
                  setForm({ ...form, campaignName: e.target.value })
                }
                placeholder="Örn: Boğaz Köprüsü Lazer Gösterisi"
                className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Kısa Açıklama
              </label>
              <input
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Anahtar Kelimeler (virgülle ayırın)
              </label>
              <input
                value={form.keywords}
                onChange={(e) => setForm({ ...form, keywords: e.target.value })}
                placeholder="LAZER, lazer"
                className="w-full rounded border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={form.publicReplyEnabled}
                onChange={(e) =>
                  setForm({ ...form, publicReplyEnabled: e.target.checked })
                }
              />
              Gönderi Altı Yorum Yanıtları ({"{username}"} kullanabilirsiniz — her
              satır ayrı bir çeşit)
            </label>
            {form.publicReplyEnabled && (
              <textarea
                rows={3}
                value={form.publicReplyMessages.join("\n")}
                onChange={(e) =>
                  setForm({
                    ...form,
                    publicReplyMessages: e.target.value.split("\n"),
                  })
                }
                className="w-full rounded border border-border bg-background px-3 py-2 text-xs"
              />
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={form.openingDmEnabled}
                  onChange={(e) =>
                    setForm({ ...form, openingDmEnabled: e.target.checked })
                  }
                />
                Karşılama (Açılış) DM&apos;i
              </label>
              {form.openingDmEnabled && (
                <>
                  <textarea
                    rows={2}
                    value={form.openingDmMessage}
                    onChange={(e) =>
                      setForm({ ...form, openingDmMessage: e.target.value })
                    }
                    className="w-full rounded border border-border bg-background px-3 py-2 text-xs"
                  />
                  <input
                    maxLength={20}
                    value={form.openingDmButtonLabel}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        openingDmButtonLabel: e.target.value,
                      })
                    }
                    placeholder="Buton yazısı (max 20 krk)"
                    className="w-full rounded border border-border bg-background px-3 py-1.5 text-xs"
                  />
                </>
              )}
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={form.requireFollow}
                  onChange={(e) =>
                    setForm({ ...form, requireFollow: e.target.checked })
                  }
                />
                Önce Takip Şartı
              </label>
              {form.requireFollow && (
                <>
                  <textarea
                    rows={2}
                    value={form.followPromptMessage}
                    onChange={(e) =>
                      setForm({ ...form, followPromptMessage: e.target.value })
                    }
                    className="w-full rounded border border-border bg-background px-3 py-2 text-xs"
                  />
                  <input
                    maxLength={20}
                    value={form.followPromptButtonLabel}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        followPromptButtonLabel: e.target.value,
                      })
                    }
                    placeholder="Buton yazısı (max 20 krk)"
                    className="w-full rounded border border-border bg-background px-3 py-1.5 text-xs"
                  />
                </>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Ana DM Mesajı (Fiyat Listesi — max 1000 karakter) *
            </label>
            <textarea
              required
              rows={7}
              maxLength={1000}
              value={form.dmMessage}
              onChange={(e) => setForm({ ...form, dmMessage: e.target.value })}
              className="w-full rounded border border-border bg-background px-3 py-2 text-xs"
            />
            <p className="mt-1 text-[11px] text-muted">
              {form.dmMessage.length} / 1000 karakter
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                WhatsApp / Web Linki
              </label>
              <input
                value={form.whatsappUrl}
                onChange={(e) =>
                  setForm({ ...form, whatsappUrl: e.target.value })
                }
                placeholder="https://wa.me/905521737055"
                className="w-full rounded border border-border bg-background px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Link Buton Yazısı (max 20 karakter)
              </label>
              <input
                maxLength={20}
                value={form.linkButtonLabel}
                onChange={(e) =>
                  setForm({ ...form, linkButtonLabel: e.target.value })
                }
                className="w-full rounded border border-border bg-background px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-medium text-foreground">
              <input
                type="checkbox"
                checked={form.followUpEnabled}
                onChange={(e) =>
                  setForm({ ...form, followUpEnabled: e.target.checked })
                }
              />
              Hatırlatma (Follow-Up) DM&apos;i
            </label>
            {form.followUpEnabled && (
              <div className="grid gap-3 md:grid-cols-[120px_1fr]">
                <div>
                  <label className="block text-[11px] text-muted mb-1">
                    Gecikme (dk)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1440}
                    value={form.followUpDelayMinutes}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        followUpDelayMinutes: Number(e.target.value),
                      })
                    }
                    className="w-full rounded border border-border bg-background px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-muted mb-1">
                    Hatırlatma Mesajı
                  </label>
                  <input
                    value={form.followUpMessage}
                    onChange={(e) =>
                      setForm({ ...form, followUpMessage: e.target.value })
                    }
                    className="w-full rounded border border-border bg-background px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingId(null)}
              className="rounded border border-border px-4 py-2 text-xs text-muted hover:text-foreground"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded bg-accent px-4 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Kaydediliyor..." : "Şablonu Kaydet"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="panel h-40 rounded" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {presets.map((p) => (
            <div
              key={p.id}
              className="panel flex flex-col justify-between rounded-lg border border-border bg-surface p-4"
            >
              <div className="space-y-2">
                <div className="text-sm font-semibold text-foreground">
                  {p.label}
                </div>
                {p.subtitle && (
                  <p className="text-xs text-muted">{p.subtitle}</p>
                )}
                <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] text-muted">
                  {p.keywords && (
                    <span className="rounded bg-background px-2 py-0.5 border border-border">
                      Kelimeler: {p.keywords}
                    </span>
                  )}
                  {p.requireFollow && (
                    <span className="rounded bg-background px-2 py-0.5 border border-border">
                      Takip Şartı
                    </span>
                  )}
                  {p.followUpEnabled && (
                    <span className="rounded bg-background px-2 py-0.5 border border-border">
                      +{p.followUpDelayMinutes} dk Hatırlatma
                    </span>
                  )}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
                <Link
                  href={`/campaigns/new?preset=${p.id}`}
                  className="rounded bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent hover:bg-accent/20"
                >
                  Kampanyada Kullan
                </Link>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEdit(p)}
                    className="text-xs text-muted hover:text-foreground"
                  >
                    Düzenle
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(p.id)}
                    className="text-xs text-error hover:underline"
                  >
                    Sil
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

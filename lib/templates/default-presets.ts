export interface CampaignPresetInput {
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

export const DEFAULT_TR_PRESETS: CampaignPresetInput[] = [
  {
    label: "🔴 Köprüde Lazer (Fiyat + Takip Şartı)",
    subtitle: "LAZER kelimesine 3 yorum yanıtı + karşılama DM + takip şartı + 45 dk hatırlatma + WhatsApp",
    campaignName: "Boğaz Köprüsü Lazer Gösterisi",
    triggerScope: "any",
    keywords: "LAZER, lazer",
    dmTriggerEnabled: true,
    publicReplyEnabled: true,
    publicReplyMessages: [
      "Merhaba @{username} 🔴 Boğaz Köprüsü lazer gösterisi fiyat listesini DM kutunuza gönderdik, mesaj isteklerinizi kontrol edebilirsiniz ✨",
      "Selam @{username} ✨ Köprüde lazer gösterisi detaylarını ve fiyatlarını DM'den ilettik, inceleyebilirsiniz!",
      "@{username} merhaba 🔴 Boğaz Köprüsü lazer paketlerimizi DM kutunuza bıraktık, sorunuz olursa oradan yazabilirsiniz ✨",
    ],
    openingDmEnabled: true,
    openingDmMessage:
      "Merhaba {username} 👋 Boğaz Köprüsü'nde Kişiye Özel Lazer Gösterisi fiyat listemizi görmek için aşağıdaki butona dokunmanız yeterli 🔴✨",
    openingDmButtonLabel: "Fiyat Listesini Gör",
    requireFollow: true,
    followPromptMessage:
      "Merhaba {username} ✨ Fiyat listemizi görebilmek için önce @havaifisekzamani hesabımızı takip etmeniz gerekiyor. Takip ettikten sonra aşağıdaki butona dokunun, liste anında gelsin 🔴",
    followPromptButtonLabel: "Takip Ediyorum",
    followUpEnabled: true,
    followUpMessage:
      "Merhaba {username} ✨ Boğaz Köprüsü lazer gösterimizle ilgili aklınıza takılan bir soru veya istediğiniz bir tarih varsa buradan ya da WhatsApp'tan yazabilirsiniz 🔴",
    followUpDelayMinutes: 45,
    dmMessage: `Merhaba {username} 👋

🔴 Boğaz Köprüsü'nde Lazer Gösterisi Fiyat Listesi

1️⃣ Köprüde Lazer - 900₺
• İstediğiniz yazıyı lazerle köprüye yansıtıyoruz.
• Profesyonel fotoğraf ve video çekimi yaparak size teslim ediyoruz.

2️⃣ Fotoğraflı Köprüde Lazer - 1.300₺
• Seçtiğiniz yazıyı lazerle köprüye yansıtıyoruz.
• Ek olarak istediğiniz özel bir görseli de yansıtabiliyoruz.
• Profesyonel fotoğraf ve video çekimi ile teslim ediyoruz.

3️⃣ Drone Çekimli Köprüde Lazer - 1.500₺
• Lazerle yazınızı köprüye yansıtıyoruz.
• Drone ile çekilmiş profesyonel görüntülerle özel bir video klip hazırlıyoruz.

📌 Sipariş Gönderim Saatleri: 21.00 - 01.00 (Programımıza göre değişiklik gösterebilir.)
💬 Detaylı bilgi ve sipariş için aşağıdaki butondan WhatsApp'a yazabilirsiniz!`,
    whatsappUrl:
      "https://wa.me/905521737055?text=Merhaba%2C%20Bo%C4%9Faz%20K%C3%B6pr%C3%BCs%C3%BC%20Lazer%20G%C3%B6sterisi%20i%C3%A7in%20detayl%C4%B1%20bilgi%20ve%20sipari%C5%9F%20almak%20istiyorum.",
    linkButtonLabel: "WhatsApp'tan Yazın",
  },
  {
    label: "🎆 Havai Fişek (Fiyat + Takip Şartı)",
    subtitle: "FİŞEK kelimesine 3 yorum yanıtı + karşılama DM + takip şartı + 45 dk hatırlatma + WhatsApp",
    campaignName: "Kişiye Özel Havai Fişek Gösterisi",
    triggerScope: "any",
    keywords: "FİŞEK, FISEK, HAVAİ FİŞEK",
    dmTriggerEnabled: true,
    publicReplyEnabled: true,
    publicReplyMessages: [
      "Merhaba @{username} 🎆 Kişiye özel havai fişek fiyat listemizi DM kutunuza gönderdik, mesaj isteklerinizi kontrol edebilirsiniz ✨",
      "Selam @{username} ✨ Havai fişek gösterisi paket ve fiyatlarımızı DM'den ilettik, inceleyebilirsiniz 🎆",
      "@{username} merhaba 🎆 Tüm havai fişek paketlerimizi DM kutunuza bıraktık, detaylar için oradan yazabilirsiniz ✨",
    ],
    openingDmEnabled: true,
    openingDmMessage:
      "Merhaba {username} 👋 Kişiye Özel Havai Fişek Gösterisi fiyat listemizi görmek için aşağıdaki butona dokunmanız yeterli 🎆✨",
    openingDmButtonLabel: "Fiyat Listesini Gör",
    requireFollow: true,
    followPromptMessage:
      "Merhaba {username} ✨ Fiyat listemizi görebilmek için önce @havaifisekzamani hesabımızı takip etmeniz gerekiyor. Takip ettikten sonra aşağıdaki butona dokunun, liste anında gelsin 🎆",
    followPromptButtonLabel: "Takip Ediyorum",
    followUpEnabled: true,
    followUpMessage:
      "Merhaba {username} ✨ Kişiye özel havai fişek gösterimizle ilgili aklınıza takılan bir soru veya özel yazı fikriniz varsa buradan ya da WhatsApp'tan yazabilirsiniz 🎆",
    followUpDelayMinutes: 45,
    dmMessage: `Merhaba {username} 👋

🎆 Havai Fişek Fiyat Listesi

📌 İstediğiniz Yazı Yazılı Havai Fişek Gösterisi – 600 TL
➡️ Seni seviyorum mesajları, romantik cümleler veya notlar. Şarkı eklenebilir.

📌 Seslendirmeli Havai Fişek Gösterisi – 700 TL
➡️ Özel seslendirme ile hazırlanır. Şarkı eklenebilir.

📌 📸 Fotoğraflı Havai Fişek Gösterisi – 800 TL
➡️ Seçtiğiniz fotoğraf, havai fişek gösterisi ile birleşerek parlayan bir anıya dönüşüyor!

✨ Ekstra Özellikler:
🚀 Hızlı Teslimat (2-3 Saat): +100 TL
❤️ Tarih ve Kalp Sembolü: +50 TL
📝 Ekstra Kelime: +50 TL

💬 Detaylı bilgi ve sipariş için aşağıdaki butondan WhatsApp'a yazabilirsiniz!`,
    whatsappUrl:
      "https://wa.me/905521737055?text=Merhaba%2C%20Ki%C5%9Fiye%20%C3%96zel%20Havai%20Fi%C5%9Fek%20G%C3%B6sterisi%20i%C3%A7in%20detayl%C4%B1%20bilgi%20ve%20sipari%C5%9F%20almak%20istiyorum.",
    linkButtonLabel: "WhatsApp'tan Yazın",
  },
  {
    label: "🌙 Galata Kulesi Fotoğraflı (300 TL + Takip Şartı)",
    subtitle: "GALATA kelimesine 3 yorum yanıtı + karşılama DM + takip şartı + 45 dk hatırlatma + WhatsApp",
    campaignName: "Galata Kulesi Fotoğraflı Gösteri (GALATA)",
    triggerScope: "any",
    keywords: "GALATA, galata, GALATA KULESİ",
    dmTriggerEnabled: true,
    publicReplyEnabled: true,
    publicReplyMessages: [
      "Merhaba @{username} 🌙 Galata Kulesi fotoğraflı gösteri fiyat ve detaylarını DM kutunuza gönderdik, mesaj isteklerinizi kontrol edebilirsiniz ✨",
      "Selam @{username} ✨ Galata Kulesi gösteri detaylarını DM'den ilettik, inceleyebilirsiniz 🌙",
      "@{username} merhaba 🌙 Galata Kulesi fotoğraflı gösteri bilgimizi DM kutunuza bıraktık, sorunuz olursa oradan yazabilirsiniz ✨",
    ],
    openingDmEnabled: true,
    openingDmMessage:
      "Merhaba {username} 👋 Galata Kulesi Fotoğraflı Gösteri fiyat ve detaylarını görmek için aşağıdaki butona dokunmanız yeterli 🌙✨",
    openingDmButtonLabel: "Fiyatı Gör",
    requireFollow: true,
    followPromptMessage:
      "Merhaba {username} ✨ Fiyat bilgisini görebilmek için önce @havaifisekzamani hesabımızı takip etmeniz gerekiyor. Takip ettikten sonra aşağıdaki butona dokunun, bilgi anında gelsin 🌙",
    followPromptButtonLabel: "Takip Ediyorum",
    followUpEnabled: true,
    followUpMessage:
      "Merhaba {username} ✨ Galata Kulesi fotoğraflı gösterimizle ilgili aklınıza takılan bir soru varsa veya fotoğrafınızı iletmek isterseniz buradan ya da WhatsApp'tan yazabilirsiniz 🌙",
    followUpDelayMinutes: 45,
    dmMessage: `Merhaba {username} 👋

🌙✨ Galata Kulesi Fotoğraflı Gösteri ✨🌙

Fiyat: 300 TL

📸 Fotoğrafınız Galata Kulesi’ne yansıtılır
🎶 Romantik müzik eşliğinde büyüleyici bir an

ℹ️ Gösteriler dijital olarak hazırlanmaktadır.

💬 Detaylı bilgi ve sipariş için aşağıdaki butondan WhatsApp'a yazabilirsiniz!`,
    whatsappUrl:
      "https://wa.me/905521737055?text=Merhaba%2C%20Galata%20Kulesi%20Foto%C4%9Frafl%C4%B1%20G%C3%B6steri%20(300%20TL)%20i%C3%A7in%20detayl%C4%B1%20bilgi%20ve%20sipari%C5%9F%20almak%20istiyorum.",
    linkButtonLabel: "WhatsApp'tan Yazın",
  },
  {
    label: "💬 Fiyat Soranlar (3 Seçenekli Menü)",
    subtitle: "FİYAT / BİLGİ yazanlara 3 hizmet seçeneği (LAZER / FİŞEK / GALATA) + WhatsApp",
    campaignName: "Fiyat & Hizmet Seçimi (FİYAT)",
    triggerScope: "any",
    keywords: "FİYAT, FIYAT, NE KADAR, ÜCRET, UCRET, BİLGİ, BILGI",
    dmTriggerEnabled: true,
    publicReplyEnabled: true,
    publicReplyMessages: [
      "Merhaba @{username} ✨ Hizmet ve fiyat seçeneklerimizi DM kutunuza gönderdik, mesaj isteklerinizi kontrol edebilirsiniz!",
      "Selam @{username} 👋 Tüm gösteri ve fiyat seçeneklerimizi DM'den ilettik ✨",
      "@{username} merhaba ✨ Fiyat bilgisi için DM kutunuzu kontrol edebilirsiniz, hemen yardımcı olalım!",
    ],
    openingDmEnabled: false,
    openingDmMessage: "",
    openingDmButtonLabel: "Seçenekleri Gör",
    requireFollow: false,
    followPromptMessage: "",
    followPromptButtonLabel: "Takip Ediyorum",
    followUpEnabled: false,
    followUpMessage: "",
    followUpDelayMinutes: 45,
    dmMessage: `Merhaba {username}, nasılsınız? 👋✨
Hangi hizmetimiz için fiyat bilgisi almak istersiniz?

1️⃣ 🔴 Boğaz Köprüsü Lazer Gösterisi → LAZER yazın
2️⃣ 🎆 Kişiye Özel Havai Fişek → FİŞEK yazın
3️⃣ 🌙 Galata Kulesi Fotoğraflı Gösteri → GALATA yazın

İstediğiniz hizmetin adını buraya yazmanız yeterli, fiyat listesi anında iletilir! Dilerseniz doğrudan WhatsApp'tan da yazabilirsiniz 💬`,
    whatsappUrl:
      "https://wa.me/905521737055?text=Merhaba%2C%20g%C3%B6sterileriniz%20ve%20fiyatlar%C4%B1n%C4%B1z%20hakk%C4%B1nda%20detayl%C4%B1%20bilgi%20almak%20istiyorum.",
    linkButtonLabel: "WhatsApp'tan Yazın",
  },
];

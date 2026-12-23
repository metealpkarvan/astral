# Astral

Astroloji, doğum haritası, tarot ve arkadaş uyumu için Türkçe bir web uygulaması.

**Canlı site:** [astral-inky.vercel.app](https://astral-inky.vercel.app/)

## Özellikler

- Doğum haritası, gezegen yerleşimleri ve kişisel gökyüzü yorumları
- Günlük, haftalık ve aylık astroloji rehberleri
- Tek kart ve üç kart tarot açılımları
- Arkadaş profilleri, karşılaştırmalar ve manuel uyum analizi
- Astrokartografi haritası, şehir araması ve gezegen hatları
- Üretici başvuruları, topluluk içerikleri ve yönetici onayı
- Mobil uyumlu arayüz ve iOS ana ekranına ekleme desteği

Astrolojik ve tarot yorumları sembolik kişisel keşif içindir; kesin tahmin değildir.

## Yaşam Rehberi

`/#reading` kayıtlı profili açar. Misafirler tek seferlik hesaplama yapabilir veya bilgilerini cihazda saklayabilir. Vedik dönemler yaklaşık Lahiri farkı ve 365,25 günlük Vimşottari yılıyla hesaplanır. Jüpiter ve Satürn için ay ortası örnekleri kullanılır. Altı yıllık tablo ile yedi sistemin ortak temaları Astral’in sembolik yorum kurallarını kullanır.

Soru eşleştirme, PDF, paylaşım kartı ve mektup önizlemesi yerel olarak çalışır. İsteğe bağlı hizmetler için sunucu ayarları aşağıdadır.

- Mektuplar için `npm run db:migrate`, `RESEND_API_KEY`, doğrulanmış `ASTRAL_FROM` ve `CRON_SECRET` gerekir. Vercel günlük denetimi haftanın ve ayın son gününde ilgili abonelere gönderim yapar.
- Hesapla giriş yapanların isteğe bağlı sohbeti için `AI_GATEWAY_API_KEY` ve `ASTRAL_CHAT_MODEL` gerekir. Model adı sağlayıcı önekiyle birlikte girilir.
- İsteğe bağlı destek bağlantısı `NEXT_PUBLIC_SUPPORT_URL` ile tanımlanır.

## Teknolojiler

Next.js, React, TypeScript, Clerk, PostgreSQL, Drizzle, Astronomy Engine ve Luxon.

## Yerel kurulum

Node.js 24 ve PostgreSQL gerekir. `.env.example` dosyasını `.env.local` olarak kopyalayın ve kendi veritabanı ile Clerk bilgilerinizi girin. Gerçek anahtarları Git’e eklemeyin.

```bash
npm ci
npm run db:migrate
npm run dev
```

`DATABASE_URL` uygulama bağlantısı, `DATABASE_URL_UNPOOLED` migration bağlantısıdır. `ADMIN_EMAIL`, Clerk tarafından doğrulanmış yönetici e-posta adresi olmalıdır. Üretim ortamı için Clerk yapılandırmasını sağlayıcının yönergelerine göre tamamlayın.

## Kontroller

```bash
npm run lint
npm run build
node --env-file=.env.local --import tsx --experimental-test-module-mocks --test tests/*.test.mjs
```

Bazı entegrasyon testleri PostgreSQL bağlantısı gerektirir ve kendilerine ait geçici test kayıtlarını temizler.

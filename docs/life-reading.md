# Astral Yaşam Rehberi

## Referans ve sınırlar

[Stars Get Me](https://starsgetme.com/#reading) doğum formundan sonra geçmiş, güncel dönem, gelecekteki tarih aralıkları, harita, farklı takvimler ve sorular içeren kişisel bir sayfa sunuyor. PDF bu sayfanın belirli bir doğum anı için alınmış çıktısı. Astral her hesaplamada yeni bir rapor üretir. Örnek rapordaki kişisel bilgiler, tarihli olaylar ve yorumlar uygulamaya eklenmedi.

Gözlemleyebildiğimiz kısım, girilen bilgiler ve sonuçlar arasındaki ilişki. Kapalı sunucu kodunu, dönemleri seçen tüm kuralları veya modelin yanıtlarını doğrulayamıyoruz. Özellikle bir yılın öne çıkması, iş değişikliği ve ilişkilerin nasıl yorumlandığı Astral'in kendi kurallarına dayanır. Takvim ve gezegen hesaplarının kontrolü olay tahminlerinin doğru çıkacağını göstermez.

## Hesap sırası

1. Girilen yerel doğum anı, konumun saat dilimindeki tarihsel kurallara göre UTC'ye çevrilir. Aynı enlem ve boylamla tropikal yükselen bulunur. Astronomy Engine gezegen konumlarını verir. Saat yoksa yerel öğle bir yaklaşık değer sağlar. Yükselen ve Ay'a bağlı dönemler sunulmaz.
2. Vedik boylam için tropikal boylamdan yaklaşık Lahiri farkı çıkarılır. Ay düğümleri ortalama konumlarıyla gösterilir. [Swiss Ephemeris'in ayanamsa açıklamaları](https://www.astro.com/swisseph/swisseph.pdf#page=43) yöntemler arasındaki farka ışık tutar. Astral kendi yaklaşık hesabını kullanır.
3. [Vimşottari dönemleri](https://digitalassets.flexifunnels.com/digital_assets/6587/Dasha-Manualcer9worz_axNVxYCYWD.pdf#page=43) için Ay'ın 27 eşit dilimden hangisinde olduğu belirlenir. Dilimde tamamlanan oran, ilk ana dönemin doğumdan önce geçen kısmını verir. Alt dönem süresi, ana dönem yılı ile alt dönem yöneticisinin yılının çarpımının 120'ye bölünmesiyle bulunur. Yıl uzunluğu 365,25 gündür. Doğumdan önceki ve zaman çizelgesinden sonraki kısımlar kırpılır.
4. Jüpiter ve Satürn konumları her ayın ortasında örneklenir. Aynı koşulun sürdüğü aylar bir araya getirilir. [İki gezegenin birlikte etkilediği evler](https://prof-rishabh-shastri.com/blog/rishab/B0126.html), Satürn'ün doğum Ay'ına göre geçtiği üç burç ve doğum konumuna 3 derece yaklaşması ayrı işlenir. Kısa geçişler gözden kaçabilir. Tarihler yaklaşık aylardır.
5. BaZi ve Dokuz Yıldız hesaplarında lunar-javascript kullanılır. Numerolojide sayılar 1–9 aralığına indirgenir. [Maya takviminde](https://maya.nmai.si.edu/2012-resetting-count/meaning-of-2012) 21 Aralık 2012 tarihindeki 4 Ajaw, 13 ve 20 günlük dizilerin başlangıç referansıdır. [Myanmar gün sisteminde](https://www.calendarmyanmar.com/zodiac-signs.html) çarşambanın iki bölümü vardır. Saat yoksa iki olasılık gösterilir ve ortak tema seçimine katılmaz.
6. Altı yıllık görünümde Batı, Çin, Japon ve numeroloji hesapları ile saat biliniyorsa Vedik dönem karşılaştırılır. Her sistem bir tema önerir. Eşit sayıda öneri alan temalar birlikte gösterilir. Bu değerlerin olasılık anlamı yoktur. Özette öne çıkarılan yıl ise yeni dönemlerin başladığı farklı yaşam alanlarının sayısına göre seçilir.

## Doğrulama

`node --import tsx --test tests/life-reading.test.mjs` örnek profilde yedi sistemin sonuçlarını, farklı yönlerdeki yükselen sınırlarını, 120 yıllık döngüyü, saatsiz girişi, yıl değişimini ve aynı yerleşimlerde yaşam alanlarının ayrı yorumlanmasını denetler. Örnek profilde doğru çıkan takvim işaretleri tüm tarihler için eşleşme güvencesi vermez.

## Veri akışı

Misafir raporu tarayıcıda hazırlanır. Cihazda hatırlama isteğe bağlıdır. Geçmişte kullanıcıya uyan dönemlerin işaretleri bu tarayıcıda tutulur. PDF ile paylaşım kartı cihazda üretilir. Hazır sorular ve yıl eşleştirmesi için dış dil modeli gerekmez. Model, e-posta ve destek bağlantısına ilişkin isteğe bağlı ayarlar [kurulum sayfasındadır](../README.md).

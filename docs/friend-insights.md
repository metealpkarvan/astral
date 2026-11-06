# Arkadaş profili yorumları

Güncel, Uyum, Harita sekmeleri aynı arkadaşlık yetkisini kullanır. Ham doğum verisi gönderilmez. Uyum doğum anını, Güncel ise İstanbul takvimindeki günün saat 12.00 gökyüzünü kullanır. Gece yarısı, görünürlük, yeniden açılma ve beş dakikalık denetim `startSkyRefresh` üzerinden güncel sunucu verisini alır. Erişim reddedilirse eski ayrıntılar kaldırılır.

## Kaynaklar ve sınırlar

- [Co–Star: Aspects](https://www.costarastrology.com/how-does-astrology-work/aspects): temel açılar ve kavuşum/karşıtın tek başına olumlu veya olumsuz olmaması. Astral yalnızca beş büyük açıyı kullanır.
- [Co–Star: Transits & Orbs](https://www.costarastrology.com/how-does-astrology-work/transits-orbs): güncel gökyüzünün doğum yerleşimleriyle karşılaştırılması ve farklı amaçlarda değişen açı toleransları.
- [Co–Star: About](https://www.costarastrology.com/about): doğum haritası, güncel yorum ve arkadaş haritası karşılaştırmasının ayrı işlevleri.
- [Co–Star: örnek harita](https://www.costarastrology.com/cecirculo): gezegenlerin yorum başlıkları; Jüpiter/Satürn sosyal, dış gezegenler daha geniş dönemlerle ilgilidir. Görsel ve yorumlar kopyalanmadı; Türkçe metinler Astral için yazıldı.
- [Astrodienst: Partner FAQ](https://www.astro.com/faq/fq_fh_sr_part_e.htm): eşleştirme yerine mevcut ilişkinin iki haritayla anlaşılması. Tam sayfa erişimi tarayıcı kontrolü nedeniyle mümkün olmadı; sayfanın arama özeti doğrulandı.
- [Astronomy Engine](https://github.com/cosinekitty/astronomy): projedeki tropikal ekliptik konum hesabı. Konumlar astronomik hesap; metin ve puanlar astrolojik editoryal yorumdur.

Co–Star’ın kapalı algoritması veya metinleri kullanılmıyor. Araştırma, yorumların bilimsel olarak doğrulandığı ya da bir ilişki sonucunun öngörülebileceği anlamına gelmez. Yüzdeler istatistiksel olarak kalibre edilmedi; diğer kişinin hislerini, gerçek yaşantısını veya gelecekteki olayları ölçmez.

## Temel uyum puanı

Güneş, Ay, Merkür, Venüs, Mars, Jüpiter, Satürn ve yükselen karşılaştırılır. Doğum saati bilinmeyen kişinin Ayı/yükseleni puan ve açı hesabından tamamen çıkarılır. Burç isimleri ve elementler açıklama oluşturur; tek başlarına puan kazandırmaz.

- Büyük açılar: 0, 60, 90, 120, 180°. Sınır Güneş/Ay içeren bağlantılarda 6°, diğerlerinde 4°.
- Yakınlık ağırlığı: `(1 - orb / sınır)² × açı önemi`. Açı önemi kavuşumda 1,2; karşıt/kare/üçgende 0,75; altmışlıkta 0,6. Açının sınırında etki sıfıra yaklaşır.
- Her başlığın gezegen çiftleri ve ağırlıkları `compatibilityThemes` içinde açıkça tanımlıdır. Aynı Jüpiter/Satürn arasındaki bağlantı 0,2 ile ağırlıklandırılır; kuşak benzerliği kişisel uyumu belirleyemez.
- Üçgen +0,9, altmışlık +0,7, kare −1. Kavuşum ve karşıt `aspectPolarity` içinde gezegen çiftine göre değerlendirilir. Örneğin Ay–Satürn kavuşumu ağırlık/sorumluluk, Güneş–Ay kavuşumu kimlik/duygu bağı; Venüs–Mars karşıtı çekim ile tempo farkı olarak ele alınır. Güneş–Ay ve Ay–Merkür karşıtları tamamlayıcılık (+0,6); Ay–Satürn/Mars gibi çiftler gerilim (−0,5), diğer karşıtlar nötr aktivasyon olarak puanlanır.
- Başlık puanı: `50 + 45 × (destek - baskı) / (destek + baskı + 0,55)`. Belirgin açı yoksa başlık puanı `null` olur; eksik ana yerleşimde de yüzde üretilmez. Gerçek bir nötr bağlantı veya dengeli destek/gerilim 50 olabilir.
- Enerji uyumu, yalnızca puanlanmış başlıkların ağırlıklı ortalamasıdır; `energy` hiçbir başlık puanlanamadığında `null` olur. `coverage` bilinen yerleşimleri, `scoredCoverage` puanlanan başlıkları sayar: kimlik 1; duygu 1,3; iletişim 1,1; sevgi 1,1; hareket 0,8; hayata bakış 0,35; sorumluluk 0,65; yaklaşım 0,5.
- Karışık başlıkta olumlu ve zorlayıcı kanıtın ikisi de gösterilir. Kısa özet en güçlü gerçek bağlantıdan, ayrıntı iki kişinin ayrı burç/gezegen yerleşiminden yazılır.

13 Ekim puan incelemesi ve modelin sınırları: [reports/astrology-score-audit-2026-10-13.md](../reports/astrology-score-audit-2026-10-13.md). Bu değişiklik doğum verileri aynı kalırken genel uyumu bir kez yeniden hesaplatır; sonrasında günlük zamanla değişmez.

## Günlük değişim

Günün on gezegeni her kişinin sekiz temel yerleşimine ayrı ayrı bağlanır. 3° sınır ve karesel yakınlık ağırlığı uygulanır. Hızlı ve yavaş gezegenlerin günlük ağırlıkları `transitWeights` içinde açıklanır; Jüpiter/Satürn doğum hedefleri 0,45 ile azaltılır. Açı sınırındaki çok zayıf sinyaller gösterilmez.

Kişinin ilgili başlıktaki etkisi `22 × (destek - baskı) / (destek + baskı + 0,7)` ile hesaplanır. İki kişinin ortalaması yalnızca puanlanmış temel başlıklara eklenir; genel yüzde üretilmeyen alanda günlük yüzde de üretilmez; sonuç 5–95 ile sınırlanır. İnce çizgi temel puanı, beyaz çubuk günlük puanı gösterir. Zıt yönlü günlük etkiler ortalamada kaybolsa bile ortak kısa özet bu farkı açıklar. Bireysel yorumlar en güçlü dört başlıkla sınırlandırılır; ilk ikisi görünür, kalanlar açılabilir.

## Doğrulama

- 0°/360° geçişi, doğru açı ve sınır dışı bağlantılar; gezegen sırasına bağımsızlık.
- Hesapların karşılıklı simetrisi, bilinmeyen saat, kuşak benzerliğinin düşük etkisi.
- Baskı eklenince puanın artmaması, desteğin puanı düşürmemesi, nötr başlangıç.
- Transit–doğum açılarının bağımsız aritmetikle kontrolü, tarih değişimi ve günlük puan sınırı.
- Kısa ve yerleşime özgü Türkçe; genel “konuşun/sorun/anlatın” önerilerinin bulunmaması.
- Gerçek Postgres’in ayrı geçici şemasında kabul, eski arkadaşlık, gizlilik ve erişimin kaldırılması.

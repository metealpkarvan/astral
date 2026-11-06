# Manuel uyum

Arkadaşlar → Manuel uyum, kayıtlı veya hesaplanmış kendi haritanı arkadaş olmayan bir kişiyle karşılaştırır. Karşı taraf için isim, tarih, saat ve şehir zorunlu değildir. En az bir ortak yerleşim gerekir; yalnızca bilinen Güneş, Ay veya yükselen burcuyla başlanabilir. Diğer beş gezegen ve burç içindeki dereceler isteğe bağlıdır.

## Bilginin kapsamı

- Tarih, saat ve şehir tam ise mevcut `calculateChart` kullanılır. Saat dilimi, yaz saati ve belirsiz yerel saat davranışı korunur. Sonuç, aynı verilerle arkadaş analizine eşittir.
- Saat bilinmiyorsa yerin saat dilimindeki tüm doğum günü örneklenir. Yer de bilinmiyorsa UTC+14 ile UTC−12 arasındaki olası anlar kapsanır. Yalnızca aralık boyunca aynı kalan burçlar alınır; derece veya yükselen üretilmez. Saatlik örnekleme ve 0,02° sınır payı kullanılır.
- Elle seçilen burç, hesaplanan burçtan önce gelir. Çelişki açıklanır ve çelişen harita çemberi gösterilmez. Elle girilen derece gerçek açı geometrisini açar; 0° geçerli bir değerdir.
- Yükselen burcu biliniyorsa Whole Sign ev numaraları burç sırasından çıkarılır. Bunun için yükselenin kesin derecesi veya doğum saati tahmin edilmez.
- Her başlık `aspects`, `signs` veya `unavailable` olarak işaretlenir. Bilinmeyen başlıklar ve derecesi bilinse de açı bulunmayan başlıklar enerji ortalamasına alınmaz. Hiçbir başlık puanlanamadığında yüzde yerine açıklama gösterilir; bilgi eksikliği %50’ye çevrilmez.

## Puanlar ve günlük etkiler

Derecesi bilinen ortak başlıklar mevcut `comparePoints` sinastri algoritmasına gider. Yalnızca burcu bilinen alanlar artık sayısal puan almaz; element, burç sırası ve yerleşimin kişisel anlamı kısa yorumlara dönüşür. Aynı burcu paylaşmak veya birbirini tamamlayan elementler tek başına genel bir yüzde değildir.

Tarih ve yer biliniyor, saat ve elle girilmiş dereceler yoksa `compareBirthWindow` doğum gününü UTC anları üzerinden beş dakikalık adımlarla örnekler. Bu yöntem tarihi saat dilimi değişimlerini doğal biçimde kapsar. Bildirilen bütün gezegen burçları ve yükselen, aday anları elemek için kullanılır. Her adayın astronomik konumları ve yükseleni aynı arkadaş sinastri hesabıyla karşılaştırılır. Genel ve başlık puanlarının örneklerdeki en küçük/en büyük değerleri `energyRange` / `scoreRange` içinde döner; tek bir saat veya tek bir yüzde seçilmez. Aralık istatistiksel güven aralığı, kesin uç sınır veya gerçekleşme olasılığı değildir. Yükselenin bilinmesi aday sayısını azaltabilir.

Girilen bilgilerle uyuşan örnek yoksa bunun nedeni açıklanır; elle seçilen burç yorumları korunur, veri sessizce değiştirilmez. Bilinmeyen yerleşimlere göre başlık puanlanmaz. Kısmi dereceler elle verilmişse bu derecelerin normal karşılaştırması kullanılır; geri kalan alanlar nitel kalır.
Güncel sekmesinde yalnızca iki tarafta da gerçek derecesi bilinen başlıklar mevcut `friendUpdatesFromPoints` hesabına katılır. Genel yüzde üretilmeyen başlıklar günlük yüzde ortalamasından da çıkarılır; kişisel transit yorumları korunur. Diğer başlıklar günlük ortalamadan çıkarılır; burç temelli doğum uyumu Uyum sekmesinde kalır. Gökyüzü `useSky` ile gün değişiminde ve uygulamaya dönüldüğünde yenilenir.

## Veri ve arayüz

Analiz tarayıcıda hesaplanır. “Kişiyi kaydet” seçilirse girilen bilgiler `manual_people` tablosunda doğrulanmış kullanıcının kimliğine bağlı saklanır; yeni hesap veya arkadaşlık oluşturulmaz. Şehir araması mevcut `/api/places` yolunu kullanır; doğum tarihi, saat ve burçlar bu aramaya gönderilmez. Arkadaşlarım / Manuel uyum arasında geçişte form ve sonuç korunur; kaydedilmemiş giriş sayfa yenilendiğinde temizlenir. Kaydedilenler “Kaydedilen kişiler” listesinden yeniden açılır; sonuç ve günlük transitler güncel gökyüzüyle hesaplanır.

Kısmi veride Güncel / Uyum / Yerleşimler, tam haritada Güncel / Uyum / Harita gösterilir. Derecesiz nitel sonuçlar “burç temelli · sayısal puan yok” olarak işaretlenir. Saat aralığından hesaplananlar “saat örneklerine göre” olarak ayrılır. Yüzdeler Astral’in editoryal, sembolik indeksidir; ölçülmüş ilişki olasılığı değildir.

PUT /api/manual-people/:uuid idempotent kayıt ve düzenleme, GET /api/manual-people listeleme, DELETE /api/manual-people/:uuid silme sağlar. Sahip kimliği oturumdan alınır. Başkasının UUID’siyle düzenleme ve silme engellenir. Kişiler aramada, arkadaşlara veya üreticilere gösterilmez. Astral verilerini silme işlemi bu kayıtları da siler. Migration: `0004_happy_calypso.sql`.

`tests/manual-birth-window.test.mjs` adayların verilen bütün burçlara uymasını, bağımsız saat ızgarasıyla aralık eşitliğini, yükselenle daralma, tam saatle aynı arkadaş sonucunu, çelişkili giriş ve yalnızca burçla nitel yorum davranışını doğrular.

## Doğrulama

`tests/manual-people-flow.test.mjs` gerçek Postgres üzerinde ayrı test şemasında kayıt/yeniden giriş/düzenleme/silme, eksik alanlar, aynı isteğin tekrarı, başka hesaptan erişim, istek kaynağı ve tüm verileri silme davranışını doğrular. `tests/manual-compatibility.test.mjs` yalnızca üç burç, saat bilinmeyen tarih/yer, tek burç, 0° ve 0 indeksli Koç, belirsiz zaman aralığı, tam arkadaş hesabıyla eşitlik, çelişkili manuel giriş, gün değişimi ve Whole Sign evlerini kapsar. Arkadaş izinleri ve mevcut sinastri davranışı da regresyon testleriyle korunur. 320 ve 390 piksel arayüzde alanların isteğe bağlılığı, form gönderimi, sonuç sekmeleri ve yatay taşma kontrol edilmiştir.

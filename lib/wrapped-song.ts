import { signs } from './astrology';

// An editorial pairing, independent of listening history. The two versions of each
// theme correspond to fire/air and earth/water respectively.
type Pick = [title: string, artist: string, reason: string, signOff: string];
const pairs: Record<string, [Pick, Pick]> = {
  Güneş: [
    [
      'Şımarık',
      'Tarkan',
      'Biraz ilgi görmekten keyif aldığını saklamadığın anlar için.',
      'Bugün de azıcık şımar be, hakkındır.',
    ],
    [
      'Kendime Yeni Bir Ben Lazım',
      'Sertab Erener',
      'Kendini baştan tanımlama fikrinin ağır bastığı bir yıla yakışıyor.',
      'Kendini yenilerken en sevdiğim huylarını silme sakın.',
    ],
  ],
  Ay: [
    [
      'Aşkın Olayım',
      'Simge',
      'İçinden geçenleri sonunda yüksek sesle söyleme isteğine uyuyor.',
      'Bi’ kere de nazını başkası çeksin, ölmezler.',
    ],
    [
      'Dünyadan Uzak',
      'Pinhani',
      'Sadece yanında rahat ettiğin insanlarla kalmak istediğin akşamlar için.',
      'Gel bi’ sarılayım. Gerisini yarın dert ederiz.',
    ],
  ],
  Merkür: [
    [
      'Deli',
      'mor ve ötesi',
      'Kafandaki kalabalıktan kendi sesini ayırt etmeye çalıştığın anlar için.',
      'Şu kafanın içindeki grup sohbetini bi’ sessize al artık.',
    ],
    [
      'Beni Sen İnandır',
      'Pinhani',
      'Birinin sözünü duymakla ona inanmak arasında gidip gelmeye uyuyor.',
      'Her lafın altından anlam çıkmaz be, bazen millet boş yapıyor.',
    ],
  ],
  Venüs: [
    [
      'Senden Daha Güzel',
      'Duman',
      'Birini görünce bütün havanın değiştiği o iki saniyeye yakışıyor.',
      'Kendine de şu hoşlandığın kişiye baktığın gibi baksana be.',
    ],
    [
      'Öyle Kolaysa',
      'Mabel Matiz',
      'Sevmekle bir ilişkide kendinden ödün vermek arasındaki ince çizgi için.',
      'Seni sevmenin de bi’ zahmeti olsun, her şeyi sen mi yapacaksın?',
    ],
  ],
  Mars: [
    [
      'Hadi Bakalım',
      'Sezen Aksu',
      'Bir noktada beklemekten sıkılıp ilk adımı atma isteğine uyuyor.',
      'Şimdi bi’ su iç, dünyayı kurtarmaya beş dakika ara verdik.',
    ],
    [
      'Sil Baştan',
      'Şebnem Ferah',
      'Yanlış yoldan dönüp bir kez daha denemek için gereken cesareti çağrıştırıyor.',
      'Yılın bi’ kısmı yarrak gibi geçtiyse de faturayı kendine kesme be.',
    ],
  ],
  Jüpiter: [
    [
      'Kafama Göre',
      'Athena',
      'Planı bir kenara bırakıp merakının peşine düştüğün anlar için.',
      'Büyük hayal kurmak bedava, sen niye yine en ucuzunu seçiyorsun?',
    ],
    [
      'Dönence',
      'Barış Manço',
      'Hep aynı yerde dönüyor gibi hissederken önünde yeni bir yol açılmasına uyuyor.',
      'Yol uzadı diye yanlış yere gidiyorsun sanma, tamam mı?',
    ],
  ],
  Satürn: [
    [
      'Bir Derdim Var',
      'mor ve ötesi',
      'Her şeyi tek başına halletme inadının arasından çıkan o küçük isyana yakışıyor.',
      'Bi’ sal artık, evrenin tek sigortalı çalışanı sen misin lan?',
    ],
    [
      'Paramparça',
      'Teoman',
      'Dışarıdan sakin görünürken içeride biriken yorgunluğu hatırlatıyor.',
      'Bu yılın bütün boktan taraflarını sen toparlamak zorunda değilsin.',
    ],
  ],
  Yükselen: [
    [
      'Çakkıdı',
      'Kenan Doğulu',
      'Başkalarının ne diyeceğini bir anlığına unutup kendini gösterme hâli için.',
      'Seni tuhaf bulurlarsa beni çağır, beraber daha tuhaf oluruz.',
    ],
    [
      'Gülümse',
      'Sezen Aksu',
      'Kendini olduğun gibi gösterebildiğin insanların yanındaki rahatlığa uyuyor.',
      'Herkese kendini sevdireceksin diye canın çıktı. Ben seni böyle de seviyorum.',
    ],
  ],
};

const opening: Record<string, string> = {
  Koç: 'daha “dur bi’” derken sen çoktan yapıp pişman olmuşsun.',
  Boğa: '“ben inatçı değilim” diye üç saattir aynı şeyi savunuyorsun.',
  İkizler: 'seninle baş başa kalalım dedim, kafandaki herkes gelmiş.',
  Yengeç: 'birinin mesajın sonuna koyduğu noktayı hâlâ mı düşünüyoruz?',
  Aslan: '“beni fark etmesinler” diye giydiğin kombine bak, gözüm kamaştı.',
  Başak: 'sana “biraz dinlen” dedik, dinlenme programı hazırlamışsın.',
  Terazi: 'kararsızlığın konusunda bile kararsızım.',
  Akrep: '“umurumda değil” dediğin şeyin saatini bile hatırlıyorsun.',
  Yay: 'sana azıcık hava al dedik, sen uçak bileti bakıyorsun.',
  Oğlak: '“akışına bıraktım” diyorsun da akışa son tarih vermişsin.',
  Kova: '“anlatması uzun” deyip sustun ya, ben çayımı alıp gelmiştim.',
  Balık: 'daha ilk buluşma yok, sen kafanda ayrılık sahnesine müzik seçiyorsun.',
};

export function wrappedSong(sunSign: number, point?: string) {
  const { name, element } = signs[sunSign];
  const side = element === 'Hava' || element === 'Ateş' ? 0 : 1;
  const [title, artist, reason, signOff] = pairs[point ?? 'Güneş'][side];
  return {
    title,
    artist,
    reason,
    note: opening[name] + ' ' + signOff,
    spotify: 'https://open.spotify.com/search/' + encodeURIComponent(artist + ' ' + title),
  };
}

import type { GuideEvidence } from './daily-personal-summary';

type Period = 'weekly' | 'monthly';
type Line = [title: string, flow: string, friction: string, action: string, pause: string];

// Keep the time horizons separate. Short windows describe a concrete moment;
// long windows describe habits, commitments and changes that take time.
const weekly: Line[] = [
  [
    'Bu kez ilk sözü sen söyle.',
    'aklındaki fikri ortaya atmak için uygun bir fırsat doğabilir.',
    'kendini kanıtlama isteği seni istemediğin bir işe itebilir.',
    'İlk adımı atmak',
    'Hemen evet demek',
  ],
  [
    'Yakınlık bazen küçük bir jestle başlar.',
    'birinin sana yaptığı küçük bir jest aranızdaki mesafeyi azaltabilir.',
    'küçük bir kırgınlık, beklediğinden fazla yer kaplayabilir.',
    'Sevdiğin birine vakit ayırmak',
    'Sessizliği kişisel almak',
  ],
  [
    'Yarım kalan bir konuşma geri dönebilir.',
    'eski bir soruna beklenmedik bir cevap bulabilirsin.',
    'aceleyle yazılmış bir mesaj yanlış anlaşılabilir.',
    'Yarım kalan bir işi bitirmek',
    'İlk duyduğuna inanmak',
  ],
  [
    'Bir planın gerçek bedeli zamanın olabilir.',
    'küçük bir değişiklikle bütçende veya takviminde yer açılabilir.',
    'son anda çıkan bir masraf ya da ek iş planını zorlayabilir.',
    'Önceliklerini sıralamak',
    'Plansız masraf yapmak',
  ],
  [
    'Sıradaki adım sandığından yakın.',
    'beklettiğin bir işe dönmek için gerekli cesareti bulabilirsin.',
    'her şeyi aynı anda bitirmeye çalışmak hızını kesebilir.',
    'Bir taslağı tamamlamak',
    'Günü işlerle doldurmak',
  ],
  [
    'Bir akşamı boş bırak.',
    'yalnız geçireceğin birkaç saat sana iyi gelebilir.',
    'biriken yorgunluk, küçük aksilikleri büyütmene yol açabilir.',
    'Kısa bir mola vermek',
    'Uykudan kısmak',
  ],
];
const monthly: Line[] = [
  [
    'Bu ay neyi kendin için yapacaksın?',
    'başkasının fikrine uyum sağlamak yerine kendi yönünü seçmek kolaylaşabilir.',
    'çevrenin senden beklediği rolle olmak istediğin kişi arasındaki farkı daha çok hissedebilirsin.',
    'Kendi projen için yer açmak',
    'Onay bekleyerek ertelemek',
  ],
  [
    'Bir ilişkide alıştığın düzen değişebilir.',
    'güvendiğin biriyle daha kalıcı bir bağ kurmak isteyebilirsin.',
    'sürekli alttan aldığın bir ilişkide karşılık görme ihtiyacın belirginleşebilir.',
    'Karşılıklı emeği gözetmek',
    'Tek taraflı çabayı sürdürmek',
  ],
  [
    'Merakın yeni bir yön kazanıyor.',
    'bir süredir öğrendiklerini kullanabileceğin bir fırsat çıkabilir.',
    'birçok konuyla aynı anda ilgilenmek asıl merakını gölgeleyebilir.',
    'Bir beceride derinleşmek',
    'Birden fazla işe başlamak',
  ],
  [
    'Neye değer verdiğini takvimin söylüyor.',
    'düzenli bir harcamanı değiştirerek uzun vadeli bir isteğine yer açabilirsin.',
    'emeğinin karşılığını alamadığın bir işi sürdürmek zor gelebilir.',
    'Düzenli giderleri incelemek',
    'Emeğini küçümsemek',
  ],
  [
    'Uzun süredir emek verdiğin iş nereye gidiyor?',
    'küçük adımların bir araya gelip görünür bir sonuca dönüştüğünü fark edebilirsin.',
    'eski bir sorumluluk yeni bir hedefe ayıracağın zamanı daraltabilir.',
    'Hedefin için tarih belirlemek',
    'Her işi üstlenmek',
  ],
  [
    'Yükünü hafifletecek bir alışkanlık seç.',
    'günlük düzeninde yapacağın küçük bir değişiklikle kendine daha çok vakit ayırabilirsin.',
    'başkalarının ihtiyaçlarını hep öne koymanın seni ne kadar yorduğunu görebilirsin.',
    'Dinlenmeye düzenli yer ayırmak',
    'Molayı ödül saymak',
  ],
];
const challenges = {
  weekly: [
    'Her teklif sana göre olmayabilir.',
    'Küçük bir söz bu hafta içine oturabilir.',
    'Bir mesajdan kaç anlam çıkar?',
    'Planında biraz boşluk kalsın.',
    'Önce hangisini bitirmek istiyorsun?',
    'Bir akşamlığına telefonu sessize al.',
  ],
  monthly: [
    'Başkalarının planında kendine yer arama.',
    'Hep sen mi alttan alıyorsun?',
    'Her merakın peşinden aynı anda gidemezsin.',
    'Bu kadar emek neye değiyor?',
    'Yeni bir hedef için neyden vazgeçebilirsin?',
    'Kendini hep en sona mı bırakıyorsun?',
  ],
};
const topics: Record<string, number> = {
  Güneş: 0,
  Yükselen: 0,
  Ay: 1,
  Venüs: 1,
  Merkür: 2,
  Jüpiter: 2,
  Satürn: 3,
  Mars: 4,
  MC: 4,
  Uranüs: 0,
  Neptün: 5,
  Plüton: 5,
};
const shortMovers = ['Ay', 'Merkür', 'Venüs', 'Güneş', 'Mars'];
const formatDate = new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', day: 'numeric', month: 'long' });
const date = (iso: string) => formatDate.format(new Date(iso + 'T12:00:00Z'));

export function periodSummary(period: Period, evidence: GuideEvidence[], days: number, fallback: number) {
  const short = period === 'weekly';
  const lines = short ? weekly : monthly;
  // Strength has already been summed over the whole window and divided by its length.
  // For weeks, recover the mean strength on active days; for months, reward persistence.
  const priority = (e: GuideEvidence) =>
    short
      ? ((e.strength * days) / e.days) *
        (shortMovers.includes(e.transit) ? 1.4 : 1) *
        (e.days < days ? 1.25 : 1)
      : e.strength * (1 + e.days / days);
  const ranked = evidence.slice().sort((a, b) => priority(b) - priority(a) || a.date.localeCompare(b.date));
  const lead = ranked[0];
  const main = lead ? (topics[lead.natal] ?? fallback) : fallback;
  const gap = short ? 2 : 8;
  const other = ranked.find(
    (e) => topics[e.natal] !== main && Math.abs(Date.parse(e.date) - Date.parse(lead.date)) >= gap * 86400000,
  );
  const selected = other ? [lead, other].sort((a, b) => a.date.localeCompare(b.date)) : lead ? [lead] : [];
  const slots = [
    main,
    ...selected.map((e) => topics[e.natal]),
    fallback,
    ...ranked.map((e) => topics[e.natal]),
    0,
    1,
    2,
  ];
  const unique = Array.from(new Set(slots.filter((n) => lines[n]))).slice(0, 3);
  const body = selected
    .map((e, i) => {
      const [, flow, friction] = lines[topics[e.natal] ?? fallback];
      return date(e.date) + (i ? ' civarındaysa ' : ' civarında ') + (e.polarity < 0 ? friction : flow);
    })
    .join(' ');
  return {
    title: lead?.polarity < 0 ? challenges[period][main] : lines[main][0],
    body: body || 'Bu ' + (short ? 'hafta ' : 'ay ') + lines[fallback][1],
    do: unique.map((n) => lines[n][3]),
    dont: unique.map((n) => lines[n][4]),
    evidence: [...selected, ...ranked.filter((e) => !selected.includes(e))].slice(0, 3),
  };
}

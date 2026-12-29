import type { DailyFriendCard, FriendUpdates } from '@/lib/friend-updates';
import { CompatibilityMeter, EnergyScore } from './friend-compatibility';
function EffectCard({ card }: { card: DailyFriendCard }) {
  return (
    <details className="av-row">
      <summary>
        <span className="mono-label">
          {card.label} ·{' '}
          {card.tone === 'supportive'
            ? 'DESTEKLEYİCİ'
            : card.tone === 'challenging'
              ? 'DAHA YOĞUN'
              : 'HAREKETLİ'}
        </span>
        <b>{card.title}</b>
      </summary>
      <p>{card.text}</p>
      <details>
        <summary>Etkinin kaynağı</summary>
        <ul>
          {card.factors.map((f) => (
            <li key={`${f.transit}-${f.natal}-${f.angle}`}>
              <strong>
                Gökyüzündeki {f.transit} · {f.aspect} · doğum {f.natal}
              </strong>
              <span>
                {f.angle}° · tam açıdan fark {f.orb.toFixed(2)}°
              </span>
            </li>
          ))}
        </ul>
      </details>
    </details>
  );
}
function Day({ cards, title }: { cards: DailyFriendCard[]; title: string }) {
  return (
    <section className="friend-individual-day">
      <h2>{title}</h2>
      {cards.length ? (
        cards.slice(0, 2).map((card) => <EffectCard key={card.key} card={card} />)
      ) : (
        <p className="notice">Seçilen açı sınırı içinde belirgin bir günlük etki bulunmuyor.</p>
      )}
      {cards.length > 2 && (
        <details className="friend-extra-effects">
          <summary>Diğer günlük etkiler · {cards.length - 2}</summary>
          {cards.slice(2).map((c) => (
            <EffectCard key={c.key} card={c} />
          ))}
        </details>
      )}
    </section>
  );
}
export function FriendDailyUpdates({
  updates,
  name,
  partial = false,
}: {
  updates: FriendUpdates;
  name: string;
  partial?: boolean;
}) {
  const date = new Date(`${updates.date}T12:00:00Z`).toLocaleDateString('tr-TR', {
    timeZone: 'Europe/Istanbul',
    day: 'numeric',
    month: 'long',
  });
  return (
    <section className="friend-updates">
      <div className="editorial-title">
        <span className="mono-label">{date} · İKİNİZİN GÜNLÜK RİTMİ</span>
        <h2>{updates.title}</h2>
      </div>
      <EnergyScore value={updates.energy} baseline={updates.baseline} summary={updates.summary} />
      <div className="av-today">
        <div className="av-order">
          Bugün <span>İnce çizgi genel uyumunuzu gösterir</span>
        </div>
        {updates.themes.map((t) => (
          <details key={t.key} className="av-row">
            <summary>
              <span className="av-comparison">
                <span className="av-symbol" aria-hidden="true">
                  {t.glyph}
                </span>
                <span>
                  <b>{t.label}</b>
                  {t.score !== null && (
                    <CompatibilityMeter value={t.score} baseline={t.baseline} label={t.label} />
                  )}
                </span>
                <span>{t.score === null ? '—' : '%' + t.score}</span>
              </span>
            </summary>
            {t.score === null ? (
              <p>
                {t.scoreReason === 'no-aspects'
                  ? 'Belirgin bir açı yok.'
                  : partial
                    ? 'Derece bilgisi eksik.'
                    : 'Yerleşim bilgisi eksik.'}
              </p>
            ) : (
              <p>
                {t.baseline != null && (
                  <strong>
                    Genel %{t.baseline} · {t.delta > 0 ? '+' : ''}
                    {t.delta} puan
                    <br />
                  </strong>
                )}
                {t.summary}
              </p>
            )}
          </details>
        ))}
      </div>
      <Day cards={updates.yours} title="Senin günün" />
      <Day cards={updates.theirs} title={`${name}: bugün`} />
      <details className="compatibility-method">
        <summary>Günlük yorumun yöntemi</summary>
        <p>
          Günün gökyüzü, iki doğum haritasıyla ayrı ayrı karşılaştırılır. 3° sınır içindeki transitler, açıya
          yakınlıklarına göre değerlendirilir. Transitler doğum haritaları arasındaki sinastriden ayrı
          yorumlanır. Uranüs ve Neptün kavuşumları otomatik olumlu puan kazandırmaz; hareketlilik, rahatlıkla
          aynı şey değildir. İkinizin günlük etkilerinin ortalaması puanlanmış temel başlıklara eklenir; genel
          puan üretilmeyen alanlara günlük yüzde de verilmez; tek bir günlük değişim 22 puanı aşmaz.
        </p>
        <p>
          Günlük hesap İstanbul takvimine göre saat 12.00 konumlarını kullanır. Pencere yeniden açıldığında ve
          gün değiştiğinde yenilenir. Bu bölüm, gerçek yaşantınızı veya diğer kişinin hislerini bildiğini
          iddia etmez.
        </p>
        <span className="mono-label">
          HESAP ANI{' '}
          {new Date(updates.sampleDate).toLocaleString('tr-TR', {
            timeZone: 'Europe/Istanbul',
            day: 'numeric',
            month: 'long',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </span>
      </details>
    </section>
  );
}

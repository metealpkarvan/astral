import type { Compatibility, CompatibilityTheme, SharedAspect, ScoreRange } from '@/lib/synastry';
import { compatibilityTopic, openAssistant } from '@/lib/assistant-bridge';
export const rangeLabel = (range: ScoreRange) =>
  range.min === range.max ? `~%${range.min}` : `~%${range.min}–${range.max}`;
const tones = { supportive: 'Daha akıcı', challenging: 'Farklı ritimler', neutral: 'Dengeli veya karışık' };
export function EnergyScore({
  value,
  baseline,
  summary,
  range,
  daily = false,
}: {
  value: number | null;
  baseline?: number | null;
  summary: string;
  range?: ScoreRange;
  daily?: boolean;
}) {
  const score = range?.max ?? value;
  const title = daily ? 'Bugünkü uyumunuz' : range
    ? 'Olası uyum aralığı'
    : baseline === undefined
      ? 'Genel enerji uyumu'
      : 'Bugünkü enerji uyumu';
  const diff = value !== null && baseline != null ? value - baseline : null;
  return (
    <section className="av-energy" aria-label={title}>
      {score !== null && (
        <div className="av-dial">
          <svg viewBox="0 0 160 160" fill="none" aria-hidden="true">
            {Array.from({ length: 51 }, (_, i) => (
              <path
                key={i}
                d={i % 5 ? 'M80 6v5' : 'M80 3v9'}
                transform={`rotate(${i * 5.4 - 135} 80 80)`}
                stroke={i * 2 <= score ? '#dcc499' : '#5c5a55'}
              />
            ))}
            <g strokeWidth="8" transform="rotate(135 80 80)">
              <circle cx="80" cy="80" r="60" pathLength="400" stroke="#33312e" strokeDasharray="300 400" />
              <circle
                cx="80"
                cy="80"
                r="60"
                pathLength="400"
                stroke={range ? '#746956' : '#dfc395'}
                strokeDasharray={`${score * 3} 400`}
              />
              {range && (
                <circle
                  cx="80"
                  cy="80"
                  r="60"
                  pathLength="400"
                  stroke="#edd09e"
                  strokeDasharray={`${(range.max - range.min) * 3} 400`}
                  strokeDashoffset={-range.min * 3}
                />
              )}
            </g>
            <circle cx="80" cy="20" r="5" fill="#fff2d9" transform={`rotate(${score * 2.7 - 135} 80 80)`} />
            {baseline != null && (
              <path
                d="M80 11v17"
                stroke="#fff"
                strokeWidth="2"
                transform={`rotate(${baseline * 2.7 - 135} 80 80)`}
              />
            )}
          </svg>
          <strong className={range ? 'is-range' : ''}>{range ? rangeLabel(range) : `%${score}`}</strong>
          <span aria-hidden="true">✦</span>
        </div>
      )}
      <div>
        <h3>{title}</h3>
        <p>{summary}</p>
        {diff !== null && (
          <small>
            Genel %{baseline} · {diff === 0 ? 'Aynı seviyede' : (diff > 0 ? '+' : '') + diff + ' puan'}
          </small>
        )}
        <small>
          {range
            ? daily
              ? `${range.scoredSamples} / ${range.totalSamples} saat örneği puanlandı.`
              : `${range.totalSamples} olası saatten ${range.scoredSamples} tanesi puanlandı.`
            : score === null
              ? 'Mevcut bilgilerle yüzde hesaplanamıyor.'
              : 'Sembolik puan · 100 üzerinden'}
        </small>
      </div>
    </section>
  );
}
export function CompatibilityMeter({
  value,
  baseline,
  label,
  missingText = 'Doğum saati gerekli.',
}: {
  value: number | null;
  baseline?: number | null;
  label: string;
  missingText?: string;
}) {
  if (value === null) return <p className="tiny-note">{missingText}</p>;
  return (
    <div
      className="friend-meter"
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={`Yüzde ${value}${baseline !== undefined && baseline !== null ? `, temel uyum yüzde ${baseline}` : ''}`}
    >
      <span style={{ width: `${value}%` }} />
      {baseline !== undefined && baseline !== null && (
        <i style={{ left: `${baseline}%` }} aria-hidden="true" />
      )}
    </div>
  );
}
function Aspect({ aspect, interpretation }: { aspect: SharedAspect; interpretation?: string }) {
  return (
    <li>
      <strong>
        Senin {aspect.yours} · {aspect.name} · onun {aspect.theirs}
      </strong>
      <span>
        {aspect.angle}° · tam açıdan fark {aspect.orb.toFixed(2)}°
      </span>
      {interpretation && <p>{interpretation}</p>}
    </li>
  );
}
function ThemeCard({ theme, name }: { theme: CompatibilityTheme; name: string }) {
  return (
    <details className={`compatibility-card ${theme.tone} ${theme.basis || ''}`}>
      <summary>
        <span className="av-comparison">
          <span className="av-symbol" aria-hidden="true">
            {theme.glyph}
          </span>
          <span>
            <b>{theme.label}</b>
            <small>
              {theme.yours || '—'} · {theme.theirs || '—'}
            </small>
            {theme.scoreRange ? (
              <span className="av-range">
                <i
                  style={{
                    left: theme.scoreRange.min + '%',
                    width: theme.scoreRange.max - theme.scoreRange.min + '%',
                  }}
                />
              </span>
            ) : theme.score !== null ? (
              <CompatibilityMeter value={theme.score} label={theme.label} />
            ) : null}
          </span>
          <span className={theme.scoreRange ? 'av-interval' : ''}>
            {theme.scoreRange ? rangeLabel(theme.scoreRange) : theme.score !== null ? '%' + theme.score : '—'}
          </span>
        </span>
      </summary>
      <div className="compatibility-card-detail">
        <p>
          <strong>
            Sen · {theme.yours || 'Bilinmiyor'}
            <br />
            {name} · {theme.theirs || 'Bilinmiyor'}
          </strong>
        </p>
        {theme.basis === 'signs' ? (
          <p>Yalnızca burçlar biliniyor. Derece olmadan puan hesaplanamaz.</p>
        ) : theme.scoreReason === 'no-aspects' ? (
          <p>Belirgin bir açı olmadığı için puan verilmedi.</p>
        ) : null}
        <p>{theme.summary}</p>
        <p>{theme.meaning}</p>
        {theme.detail !== theme.summary && <p>{theme.detail}</p>}
        {theme.scoreRange && (
          <p className="tiny-note">
            Bu aralık, {theme.scoreRange.totalSamples} olası saat örneğinin {theme.scoreRange.scoredSamples}{' '}
            tanesinde puanlanan bağlantılardan çıktı. Tek bir doğum saati seçilmedi; açı ve derece ayrıntıları
            kesinmiş gibi gösterilmez.
          </p>
        )}
        {theme.aspects.length > 0 && (
          <ul>
            {theme.aspects.map((a) => (
              <Aspect
                key={`${a.yours}-${a.theirs}`}
                aspect={a}
                interpretation={a.interpretation !== theme.summary ? a.interpretation : undefined}
              />
            ))}
          </ul>
        )}
        {theme.planet === 'Jüpiter' || theme.planet === 'Satürn' ? (
          <p className="tiny-note">
            Aynı dönemde doğan kişiler bu burcu paylaşabilir. Bu nedenle aynı Jüpiter veya Satürn arasındaki
            bağlantı düşük ağırlıkla değerlendirilir.
          </p>
        ) : null}
      </div>
    </details>
  );
}
export function FriendCompatibility({ comparison, name }: { comparison: Compatibility; name: string }) {
  return (
    <section className="friend-compatibility av-match" aria-label="Burç uyumunuz">
      <div className="editorial-title">
        <span className="mono-label">
          {comparison.basis
            ? 'BİLİNEN YERLEŞİMLERİN KARŞILAŞTIRMASI'
            : 'DOĞUM HARİTALARINIZIN KARŞILAŞTIRMASI'}
        </span>
        <h2>Aranızdaki temel ritim.</h2>
      </div>
      <EnergyScore value={comparison.energy} range={comparison.energyRange} summary={comparison.summary} />
      <button
        type="button"
        className="orbit-discuss"
        onClick={() => openAssistant({ topic: compatibilityTopic(comparison) })}
      >
        Bu uyumu asistanla tartış ↗
      </button>
      <div className="av-order">
        Sen · {name} <span>Yorum için satıra dokun</span>
      </div>
      {(['supportive', 'challenging', 'neutral'] as const).map((tone) => {
        const items = comparison.themes.filter((t) => t.tone === tone && t.basis !== 'unavailable');
        return items.length ? (
          <section className={`compatibility-group ${tone}`} key={tone}>
            <h2 className="mono-label">{tones[tone]}</h2>
            {items.map((t) => (
              <ThemeCard key={t.key} theme={t} name={name} />
            ))}
          </section>
        ) : null;
      })}
      {comparison.basis && comparison.themes.some((t) => t.basis === 'unavailable') && (
        <details className="manual-data-note">
          <summary>Bilgi eklersen açılacak başlıklar</summary>
          <p>
            {comparison.themes
              .filter((t) => t.basis === 'unavailable')
              .map((t) => t.label)
              .join(' · ')}
          </p>
          <p>
            Bu alanlar puana katılmadı. Bildiğin diğer burçları ekleyerek karşılaştırmayı genişletebilirsin.
          </p>
        </details>
      )}
      <details className="compatibility-method">
        <summary>Puan nasıl hesaplanıyor?</summary>
        {comparison.scoredCoverage !== undefined && (
          <p>
            {comparison.coverage} başlığın {comparison.scoredCoverage} tanesinde{' '}
            {comparison.basis === 'window' ? 'puan aralığı' : 'puan'} hesaplandı. Açı bulunmayanlar ortalamaya
            katılmadı.
          </p>
        )}
        {comparison.limited && <p>Sadece bilinen yerleşimler ve varsa olası saat aralıkları kullanıldı.</p>}
        {comparison.basis === 'window' ? (
          <p>
            Doğum tarihi ve yerindeki gün, beş dakikalık aralıklarla örneklenir. Elle bildirdiğin burçlara
            uyan anların her birinde gerçek gezegen konumları ve yükselen hesaplanır. Aynı sinastri yöntemi bu
            olası haritalara uygulanır; tek bir saat seçmek yerine çıkan en küçük ve en büyük puan gösterilir.
            Bu, örneklenen bir model aralığıdır; kesin sınır veya istatistiksel güven aralığı değildir.
          </p>
        ) : (
          comparison.basis &&
          comparison.basis !== 'aspects' && (
            <p>
              Yalnızca burcu bilinen başlıklar nitel olarak yorumlanır; burç isimlerinden kesin açı, orb veya
              genel yüzde üretilmez. Ay ve yükselenini bilmek için doğum saatini girmen gerekmez; bildiğin
              burcu elle seçebilirsin.
            </p>
          )
        )}
        <p>
          {comparison.basis
            ? 'Derecesi bilinen başlıklarda iki haritanın'
            : 'Burç benzerliği tek başına puan oluşturmaz. İki haritanın'}{' '}
          gerçek gezegen açıları, açıya yakınlık ve başlıkla ilgisi birlikte değerlendirilir. Güneş veya Ay
          içeren açılarda 6°, diğerlerinde 4° sınır kullanılır. Yakın açılar daha güçlü etki eder. Açının türü
          ayrıca ağırlıklandırılır: kavuşum 1,2; karşıt, kare ve üçgen 0,75; altmışlık 0,6. Bunlar seçilen
          modelin katsayılarıdır. Karşıt açı otomatik olarak zorlayıcı sayılmaz; Güneş–Ay gibi tamamlayıcı
          çiftler ile Ay–Satürn gibi gerilimli çiftler ayrı değerlendirilir.
        </p>
        <p>
          {comparison.basis && comparison.basis !== 'aspects'
            ? 'Derecesi bilinen bir başlıkta belirgin açı yoksa yüzde üretilmez; burç temelli başlıklar sayısal puan almadan yorumlanır.'
            : 'Belirgin açı yoksa başlığa yüzde verilmez. Destekleyici ve zorlayıcı bağlantılar dengedeyse puan 50 olabilir.'}{' '}
          Enerji uyumu, puanlanan başlıkların ağırlıklı ortalamasıdır. Bilinmeyen yerleşimler ve açı
          bulunmayan başlıklar ortalamaya alınmaz. Yalnızca sınırlı bir alan puanlandıysa yüzde bütün ilişkiyi
          temsil etmez. Yüzde, Astral’in sembolik puanıdır; bilimsel bir ölçüm veya ilişki tahmini değildir.
        </p>
        <p>
          <a href="https://www.astrotheme.com/faq.php" target="_blank" rel="noreferrer">
            Sinastri ve ağırlıklandırma
          </a>{' '}
          ·{' '}
          <a
            href="https://www.costarastrology.com/how-does-astrology-work/aspects"
            target="_blank"
            rel="noreferrer"
          >
            Açılar
          </a>{' '}
          ·{' '}
          <a
            href="https://www.costarastrology.com/how-does-astrology-work/transits-orbs"
            target="_blank"
            rel="noreferrer"
          >
            Transitler ve açı sınırları
          </a>
        </p>
      </details>
    </section>
  );
}

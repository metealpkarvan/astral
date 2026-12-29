import type { DailyWindow } from '@/lib/manual-daily-window';
import type { ScoreRange } from '@/lib/synastry';
import { EnergyScore, rangeLabel } from './friend-compatibility';

export function DailyWindowView({ day, general }: { day: DailyWindow; general?: ScoreRange }) {
  const date = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', weekday: 'long', timeZone: 'UTC' });
  return (
    <section className="daily-window" aria-label="Saat bilinmeden günlük uyum">
      <p className="mono-label">{date.format(new Date(day.date + 'T12:00:00Z'))}</p>
      <EnergyScore value={null} range={day.energy ?? undefined} summary={day.summary} daily />
      {general && <p className="tiny-note">Genel uyumunuz {rangeLabel(general)} · Günlük puanlar semboliktir.</p>}
      <details className="manual-data-note">
        <summary>Hangi saatler karşılaştırıldı?</summary>
        <p>Doğum yerinin yerel saatine göre, verdiğin bilgilerle eşleşen beşer dakikalık örnekler</p>
        <strong>{day.times.join(' · ')}</strong>
        <p>Her örneği bugünün gökyüzüyle ayrı ayrı karşılaştırdık. Tek bir doğum saati seçmedik. Aralıklar, puan hesaplanabilen örneklerin en düşük ve en yüksek değerlerini gösterir.</p>
      </details>
      {day.themes.map(({ key, label, glyph, range, text }) => (
        <div className="daily-band" key={key}>
          <div><span><span aria-hidden="true">{glyph} </span>{label}</span><strong>{rangeLabel(range)}</strong></div>
          <span className="av-range" aria-hidden="true">
            <i style={{ left: range.min + '%', width: (range.max - range.min) + '%' }} />
          </span>
          {text && text !== day.summary && <p>{text}</p>}
          {range.scoredSamples !== range.totalSamples && <small>Yalnızca bazı saatlerde hesaplanabildi.</small>}
        </div>
      ))}
    </section>
  );
}

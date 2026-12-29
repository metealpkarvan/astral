'use client';
import { useState } from 'react';
import { DateTime } from 'luxon';
import { signs, zodiac, degreeLabel } from '@/lib/astrology';
import { houseTopics } from '@/lib/natal-details';
import { houseLabels } from '@/lib/life-guide';
import { lords, range, themes, topics, zone, type Reading } from '@/lib/life-timeline';
import { ChartWheel } from './chart-wheel';
import { portraitReadings } from '@/lib/portrait';

const north = [
  [50, 25],
  [25, 10],
  [10, 25],
  [25, 50],
  [10, 75],
  [25, 90],
  [50, 75],
  [75, 90],
  [90, 75],
  [75, 50],
  [90, 25],
  [75, 10],
];
const south = [1, 2, 3, 7, 11, 15, 14, 13, 12, 8, 4, 0];
export function LifeChart({ r }: { r: Reading }) {
  const [mode, setMode] = useState(0);
  const [selected, select] = useState(0);
  const { chart, vedic } = r;
  const points = (mode ? vedic.points : chart.positions).filter(
    (pt) => !chart.unknownTime || pt.name !== 'Ay',
  );
  const asc = mode ? vedic.asc : chart.ascendant;
  const start = asc === null ? 0 : zodiac(asc).sign;
  const cells = Array.from({ length: 12 }, (_, i) => {
    const sign = (start + i) % 12;
    const occupants = points.filter((p) => p.sign === sign);
    return {
      sign,
      occupants,
      description:
        (asc === null ? signs[sign].name : i + 1 + '. ev · ' + signs[sign].name) +
        ' · ' +
        (occupants.map((p) => p.name).join(', ') || 'Gezegen yok'),
    };
  });
  const active = cells[selected];
  return (
    <>
      <div className="life-options">
        {['Batı', 'Kuzey Hindistan', 'Güney Hindistan'].map((title, i) => (
          <button
            key={title}
            aria-pressed={mode === i}
            onClick={() => {
              setMode(i);
              select(0);
            }}
          >
            {title}
          </button>
        ))}
      </div>
      <p className="life-muted">
        {mode
          ? 'Yıldızlara göre hesaplanan Vedik yerleşimler. Rahu ve Ketu, Ay’ın ortalama düğümleridir.'
          : 'Mevsimlere göre hesaplanan tropikal burçlar. Yaşam dönemleri için Vedik konumlar kullanılır.'}
      </p>
      {!mode ? (
        <div className="life-wheel">
          <ChartWheel
            large
            positions={chart.positions.filter((pt) => !chart.unknownTime || pt.name !== 'Ay')}
            ascendant={asc}
            aspects={chart.aspects}
          />
        </div>
      ) : (
        <div className={mode === 1 ? 'life-india north' : 'life-india south'}>
          {mode === 1 ? (
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <path
                d="M0 0L100 100M100 0L0 100M50 0L100 50L50 100L0 50Z"
                fill="none"
                stroke="currentColor"
                strokeWidth=".3"
              />
            </svg>
          ) : (
            <span>
              ASTRAL
              <br />✦
            </span>
          )}
          {cells.map(({ sign, occupants, description }, i) => (
            <button
              key={sign}
              aria-label={description}
              onClick={() => select(i)}
              aria-pressed={i === selected}
              style={
                mode === 1
                  ? { left: north[i][0] + '%', top: north[i][1] + '%' }
                  : { gridColumn: (south[sign] % 4) + 1, gridRow: Math.floor(south[sign] / 4) + 1 }
              }
            >
              <span>
                {signs[sign].glyph}
                {i === 0 && asc !== null ? ' ↑' : ''}
              </span>
              <small>{occupants.map((p) => p.glyph).join('')}</small>
            </button>
          ))}
        </div>
      )}
      <div className="life-house-grid">
        {cells.map(({ sign, occupants, description }, i) => (
          <button key={i} aria-pressed={i === selected} aria-label={description} onClick={() => select(i)}>
            <span>
              {asc !== null ? i + 1 + ' · ' : ''}
              {signs[sign].name}
            </span>
            <strong>{occupants.map((p) => p.glyph).join(' ') || '·'}</strong>
          </button>
        ))}
      </div>
      <div className="life-highlight" aria-live="polite">
        <h3>
          {asc === null ? signs[active.sign].name : houseLabels[selected] + ' · ' + signs[active.sign].name}
        </h3>
        <p>
          {asc === null
            ? signs[active.sign].traits
            : 'Bu evin konuları arasında ' + houseTopics[selected] + ' var.'}
        </p>
        {active.occupants.map((p) => (
          <p key={p.name}>
            {p.name} · {degreeLabel(p.longitude)}
            {p.retrograde ? ' ℞' : ''}
          </p>
        ))}
      </div>
      <h3>Haritanda öne çıkanlar</h3>
      {chart.aspects.slice(0, 3).map((a) => (
        <p key={a.a + a.b}>
          <b>
            {a.a} ve {a.b} · {a.name}
          </b>
          <br />
          {chart.positions.find((p) => p.name === a.a)?.meaning} ile{' '}
          {chart.positions.find((p) => p.name === a.b)?.meaning.toLocaleLowerCase('tr')}{' '}
          {a.angle === 0
            ? 'aynı noktada yoğunlaşıyor.'
            : a.supportive
              ? 'birbirini destekleyebilir.'
              : 'arasında denge kurmak çaba isteyebilir.'}
        </p>
      ))}
      <details>
        <summary>Batı haritandaki tüm yerleşimler</summary>
        {portraitReadings(chart).map((x) => (
          <details key={x.id}>
            <summary>{x.glyph} {x.title}</summary>
            <p>{x.text}</p>
          </details>
        ))}
      </details>
    </>
  );
}
type Bar = { start: number; end: number; title: string; text: string; kind: string };
export function TimelinePlot({ r, visible }: { r: Reading; visible: number[] }) {
  const [picked, setPicked] = useState<Bar | null>(null);
  const chapters: Bar[] = [];
  for (const p of r.periods) {
    const last = chapters.at(-1);
    if (last && last.title === lords[p.major]) last.end = p.end;
    else chapters.push({ ...p, title: lords[p.major], text: themes[p.major][1], kind: 'ana' });
  }
  const rows = [
    { name: 'Ana dönemler', bars: chapters },
    ...visible.map((i) => ({
      name: topics[i][0],
      bars: r.windows.filter((w) => w.topic === i).map((w) => ({ ...w, title: w.source })),
    })),
  ].filter((row) => row.bars.length);
  const pct = (time: number) => (100 * (time - r.birth)) / (r.until - r.birth);
  const year = (time: number) => DateTime.fromMillis(time, { zone }).year;
  const slice = year(r.until) - year(r.birth);
  const date = (time: number) => DateTime.fromMillis(time, { zone }).setLocale('tr').toFormat('d MMM yyyy');
  return (
    <>
      <p className="life-muted">Çubuklara dokunarak tarihleri incele. Dikey çizgi bugünü gösterir.</p>
      <div className="life-key">
        <span>● Ana dönem</span>
        <span>● Açılım</span>
        <span>● Emek</span>
        <span>● Dönüş</span>
      </div>
      <div className="life-scroll" tabIndex={0} aria-label="Yatay kaydırılabilen dönemler">
        <div className="life-plot" style={{ minWidth: Math.max(490, slice * 17) }}>
          <div className="life-axis">
            {Array.from({ length: Math.ceil(slice / 5) }, (_, i) => (
              <span key={i}>{year(r.birth) + i * 5}</span>
            ))}
          </div>
          {rows.map((row) => (
            <div key={row.name} className="life-lane">
              <b>{row.name}</b>
              <div>
                {row.bars.map((bar) => (
                  <button
                    key={bar.start + bar.title + bar.text}
                    className={'life-bar ' + bar.kind}
                    style={{
                      left: pct(bar.start) + '%',
                      width: Math.min(100 - pct(bar.start), pct(bar.end) - pct(bar.start)) + '%',
                    }}
                    aria-label={bar.title + ' ' + range(bar)}
                    title={bar.title + ' · ' + range(bar)}
                    onFocus={() => setPicked(bar)}
                    onClick={() => setPicked(bar)}
                    onMouseEnter={() => setPicked(bar)}
                  />
                ))}
              </div>
            </div>
          ))}
          <i style={{ left: pct(r.now) + '%' }} />
        </div>
      </div>
      {picked && (
        <div className="life-highlight" role="status">
          <small>
            {date(picked.start)} – {date(picked.end - 1)}
          </small>
          <h3>{picked.title}</h3>
          <p>{picked.text}</p>
        </div>
      )}
    </>
  );
}

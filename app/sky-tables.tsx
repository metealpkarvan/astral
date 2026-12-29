'use client';
import { useState } from 'react';
import { houseTopics } from '@/lib/natal-details';
import { mod, planets, signs, type Aspect, type Sky } from '@/lib/astrology';
const glyphs: Record<number, string> = { 0: '☌', 60: '⚹', 90: '□', 120: '△', 180: '☍' };

export function AspectTable({ items, legend = false }: { items: Aspect[]; legend?: boolean }) {
  if (!items.length) return <p className="tiny-note">Bu aralıkta belirgin bir açı yok.</p>;
  return (
    <>
      <table className="av-aspects">
        <thead>
          <tr>
            <th>Gezegenler</th>
            <th>Açı</th>
            <th>Orb</th>
          </tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a.a + '-' + a.b}>
              <th scope="row">
                {a.a} · {a.b}
              </th>
              <td>
                <span data-flow={a.supportive} aria-hidden="true">
                  {glyphs[a.angle]}
                </span>
                {a.name} <small>{a.angle}°</small>
              </td>
              <td>{a.orb.toFixed(2)}°</td>
            </tr>
          ))}
        </tbody>
      </table>
      {legend && (
        <p className="tiny-note">
          Yeşil simgeler (△ ⚹) uyumu, altın renkli simgeler (□ ☍ ☌) dikkat isteyen konuları gösterir.
        </p>
      )}
    </>
  );
}

const weekdays = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];
const longDate = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
// Use the elongation of the Moon from the Sun at the sampled local noon.
// A simplified illuminated disc, not a precise phase transition time.
function disc(day: Sky['samples'][number]) {
  const phase = mod(day.positions[1].longitude - day.positions[0].longitude);
  const cos = Math.cos((phase * Math.PI) / 180);
  const sweep = phase <= 180 ? 1 : 0;
  const edge = cos >= 0 ? 1 - sweep : sweep;
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32">
      <circle cx="16" cy="16" r="14" fill="#393839" />
      <path
        fill="currentColor"
        d={`M16 2 A14 14 0 0 ${sweep} 16 30 A${Math.max(0.001, 14 * Math.abs(cos))} 14 0 0 ${edge} 16 2`}
      />
      <circle cx="16" cy="16" r="14" stroke="#ffffff30" fill="none" />
    </svg>
  );
}
export function MoonCalendar({ sky }: { sky: Sky }) {
  const days = sky.samples;
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(sky.generatedAt);
  const [choice, setChoice] = useState('');
  const selected = days.find((d) => d.date === choice) || days.find((d) => d.date === today) || days[0];
  if (!selected) return null;
  const label = (d: typeof selected) => longDate.format(new Date(d.date + 'T12:00:00Z'));
  const start = (new Date(days[0].date + 'T12:00:00Z').getUTCDay() + 6) % 7;
  return (
    <section className="av-calendar">
      <div className="section-heading">
        <h2>Ay takvimi</h2>
        <small>İstanbul · 12.00</small>
      </div>
      <div className="av-month">
        {weekdays.map((w) => (
          <small key={w}>{w}</small>
        ))}
        {days.map((d, i) => (
          <button
            key={d.date}
            style={!i ? { gridColumnStart: start + 1 } : undefined}
            aria-label={label(d) + ', Ay ' + d.moon + ', Güneş ' + d.sun}
            aria-pressed={selected === d}
            aria-current={d.date === today ? 'date' : undefined}
            onClick={() => setChoice(d.date)}
          >
            {disc(d)}
            {Number(d.date.slice(-2))}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <strong>{label(selected)}</strong>
        <span>☽ {selected.moon}</span>
        <span>☉ {selected.sun}</span>
      </div>
      <small>Bir gün seçerek Ay ve Güneş burçlarını görebilirsin. Evreler yaklaşık gösterilir.</small>
    </section>
  );
}

export function AstrologyAtlas() {
  const elements = [
    ['Ateş', 'Hareket ve ifade'],
    ['Toprak', 'Yapı ve somutluk'],
    ['Hava', 'Düşünce ve bağlantı'],
    ['Su', 'Duygu ve sezgi'],
  ];
  return (
    <div className="av-atlas">
      <details className="av-row" open>
        <summary>Dört element</summary>
        <dl>
          {elements.map(([el, theme]) => (
            <div key={el}>
              <dt>{el}</dt>
              <dd>
                {signs
                  .filter((s) => s.element === el)
                  .map((s) => s.name)
                  .join(' · ')}
                <small>{theme}</small>
              </dd>
            </div>
          ))}
        </dl>
      </details>
      <details className="av-row">
        <summary>Gezegenler ve yükselen</summary>
        <dl>
          {planets.map((p) => (
            <div key={p.name}>
              <dt>
                {p.glyph} {p.name}
              </dt>
              <dd>{p.meaning}</dd>
            </div>
          ))}
          <div>
            <dt>↑ Yükselen</dt>
            <dd>
              İlk izlenim ve dünyaya yaklaşım<small>Doğum saati gerekli</small>
            </dd>
          </div>
        </dl>
      </details>
      <details className="av-row">
        <summary>On iki ev</summary>
        <dl>
          {houseTopics.map((topic, i) => (
            <div key={i}>
              <dt>{i + 1}. ev</dt>
              <dd>{topic}</dd>
            </div>
          ))}
        </dl>
      </details>
      <details className="av-row">
        <summary>Temel açılar</summary>
        <dl>
          {['Kavuşum', 'Altmışlık', 'Kare', 'Üçgen', 'Karşıt'].map((text, i) => {
            const angle = [0, 60, 90, 120, 180][i];
            return (
              <div key={text}>
                <dt>
                  {glyphs[angle]} {angle}°
                </dt>
                <dd>
                  {text}
                  <small>{['Birleşme', 'İş birliği', 'Çaba', 'Akış', 'Denge arayışı'][i]}</small>
                </dd>
              </div>
            );
          })}
        </dl>
      </details>
    </div>
  );
}

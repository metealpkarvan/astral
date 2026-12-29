'use client';
import { Dialog, DialogTrigger, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { ChevronRight } from 'lucide-react';
import { AspectTable } from './sky-tables';
import { ElementChart } from './element-chart';
import { useState } from 'react';
import { signs, degreeLabel } from '@/lib/astrology';
import { portraitReadings, signGroups } from '@/lib/portrait';
import type { SharedChart } from '@/lib/social';
import { ChartWheel } from './chart-wheel';
import { ChartGlossary } from './chart-glossary';
export function Portrait({
  chart,
  onMethod,
  friend = false,
}: {
  chart: SharedChart;
  onMethod?: () => void;
  friend?: boolean;
}) {
  const [mode, setMode] = useState('table');
  const groups = signGroups(chart),
    readings = portraitReadings(chart);
  return (
    <div className="portrait">
      <ElementChart chart={chart} />
      <div className="chart-view-tabs" aria-label="Harita görünümü">
        <button
          className={mode === 'table' ? 'active' : ''}
          aria-pressed={mode === 'table'}
          onClick={() => setMode('table')}
        >
          Yerleşim tablosu
        </button>
        <button
          className={mode === 'wheel' ? 'active' : ''}
          aria-pressed={mode === 'wheel'}
          onClick={() => setMode('wheel')}
        >
          Harita çemberi
        </button>
      </div>
      {chart.warning && <p className="notice">{chart.warning}</p>}
      {mode === 'table' ? (
        <table className="sign-matrix av-matrix" aria-label="Burç, gezegen ve ev yerleşimleri">
          <caption>Yorumu açmak için tablodan bir yerleşim seç.</caption>
          <thead>
            <tr>
              <th scope="col">BURÇ</th>
              <th scope="col">GEZEGEN / NOKTA</th>
              <th scope="col">EV</th>
            </tr>
          </thead>
          <tbody>
            {groups.flatMap((g) =>
              g.placements.map((p, i) => (
                <tr key={`${g.sign}-${p.name}`}>
                  {i === 0 && (
                    <th className="matrix-sign" scope="rowgroup" rowSpan={g.placements.length}>
                      {signs[g.sign].name}
                    </th>
                  )}
                  <td>
                    <Dialog>
                      <DialogTrigger asChild>
                        <button className="matrix-planet" aria-label={p.name + ' yorumunu aç'}>
                          <span className="matrix-symbol">{p.glyph}</span>
                          <span>
                            {p.name}
                            <small>
                              {degreeLabel(p.longitude).split(' ').slice(0, 2).join(' ')}
                              {p.retrograde ? ' · R' : ''}
                            </small>
                          </span>
                          <ChevronRight size={14} />
                        </button>
                      </DialogTrigger>
                      {readings
                        .filter((r) => r.id === (p.name === 'Yükselen' ? 'ASC' : p.name))
                        .map((r) => (
                          <DialogContent className="av-dialog" aria-describedby={undefined} key={r.id}>
                            <div className="portrait-card">
                              <div className="portrait-card-top">
                                <span className="portrait-glyph">{r.glyph}</span>
                                <small>
                                  {r.degree}
                                  {r.house ? ` · ${r.house}. ev` : ''}
                                </small>
                              </div>
                              <DialogTitle asChild>
                                <h3>{r.title}</h3>
                              </DialogTitle>
                              {friend && <small>Yorum, haritanın sahibine hitap ediyor.</small>}
                              <ReadingBody r={r} questions={!friend} />
                            </div>
                          </DialogContent>
                        ))}
                    </Dialog>
                  </td>
                  <td className="matrix-house">{p.house || '—'}</td>
                </tr>
              )),
            )}
          </tbody>
        </table>
      ) : (
        <div className="portrait-wheel">
          <ChartWheel positions={chart.positions} aspects={chart.aspects} ascendant={chart.ascendant} large />
        </div>
      )}
      <p className="matrix-note">
        Tropikal zodyak · Tam burç ev sistemi.{' '}
        {chart.unknownTime
          ? 'Doğum saati olmadan Ay yaklaşık; evler ve yükselen gösterilmez.'
          : 'Evler, yükselen burcun 0° noktasından başlar.'}
        {onMethod && <button onClick={onMethod}>Yöntemi incele ↗</button>}
      </p>
      <ChartGlossary />
      <details className="portrait-houses">
        <summary>On iki evin tamamını gör</summary>
        {chart.houses.length ? (
          <div className="house-grid">
            {chart.houses.map((h, i) => (
              <div key={i}>
                <small>{i + 1}. EV</small>
                <strong>{degreeLabel(h)}</strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="notice">Evler için doğum saati gerekli.</p>
        )}
      </details>
      <details className="portrait-houses">
        <summary>Gezegen açılarını incele · {chart.aspects.length}</summary>
        <AspectTable items={chart.aspects} />
      </details>
    </div>
  );
}
function ReadingBody({
  r,
  questions,
}: {
  r: ReturnType<typeof portraitReadings>[number];
  questions: boolean;
}) {
  return (
    <>
      <p>{r.text}</p>
      {r.houseText && <p>{r.houseText}</p>}
      {r.retrograde && (
        <p>
          Bu gezegen doğum anında geri hareketteydi. Astrolojide bu, ilgili konuları kendi içinde daha fazla
          düşünme ve sorgulama olarak yorumlanır.
        </p>
      )}
      {r.aspects.length > 0 && (
        <div className="portrait-aspects">
          {r.aspects.map((a, i) => (
            <span key={i}>
              {a.a} · {a.name} · {a.b}
              <small>{a.orb.toFixed(2)}° orb</small>
            </span>
          ))}
        </div>
      )}
      {questions && (
        <div className="portrait-question">
          <small>KENDİNE SOR</small>
          <p>{r.question}</p>
        </div>
      )}
    </>
  );
}

export function MemberAvatar({ name, size = 'normal' }: { name: string; size?: 'normal' | 'small' }) {
  return (
    <div className={`member-avatar ${size}`} aria-hidden="true">
      <span>
        {name
          .trim()
          .split(/\s+/)
          .map((p) => p.charAt(0))
          .slice(0, 2)
          .join('')
          .toLocaleUpperCase('tr')}
      </span>
    </div>
  );
}

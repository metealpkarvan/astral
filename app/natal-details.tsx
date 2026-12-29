'use client';
import { useState, useMemo } from 'react';
import { DateTime } from 'luxon';
import { Sun, Moon, Compass, Clock } from 'lucide-react';
import { calculateChart, degreeLabel, mod, type Chart, type Profile } from '@/lib/astrology';
import { coreReading } from '@/lib/natal-details';
import { natalChartTopic, openAssistant } from '@/lib/assistant-bridge';

export function NatalDetails({ chart, profile }: { chart: Chart; profile: Profile | null }) {
  const [minutes, setMinutes] = useState(0);
  const simulation = useMemo(() => {
    if (!profile || !profile.birthTime || !minutes) return { chart, error: '' };
    try {
      const t = DateTime.fromISO(chart.utc, { zone: profile.timezone }).plus({ minutes });
      return {
        chart: calculateChart({
          ...profile,
          birthDate: t.toFormat('yyyy-MM-dd'),
          birthTime: t.toFormat('HH:mm'),
          utcOffset: t.offset,
        }),
        error: '',
      };
    } catch (e) {
      return { chart, error: e instanceof Error ? e.message : 'Bu saat denenemiyor.' };
    }
  }, [minutes, chart, profile]);
  const points = [
    {
      kind: 'sun' as const,
      title: 'Güneş · kişiliğin ve hedeflerin',
      lon: chart.positions[0].longitude,
      Icon: Sun,
    },
    {
      kind: 'moon' as const,
      title: 'Ay · duygusal ihtiyaçların',
      lon: chart.positions[1].longitude,
      Icon: Moon,
    },
    { kind: 'asc' as const, title: 'Yükselen · ilk izlenimin', lon: chart.ascendant, Icon: Compass },
  ];
  return (
    <div className="natal-details">
      <div className="section-heading">
        <h3 className="serif">Üç temel yerleşimin</h3>
        <span className="tag subtle">Tropikal zodyak</span>
      </div>
      {points.map(({ kind, title, lon, Icon }) => {
        if (lon === null)
          return (
            <div className="core-placement" key={kind}>
              <h3>
                <Icon size={18} />
                {title}
              </h3>
              <p>Yükseleni belirlemek için doğum saati gerekiyor.</p>
            </div>
          );
        const d = coreReading(kind, lon, chart);
        return (
          <details className="av-row" key={kind} open={kind === 'sun'}>
            <summary>
              <div className="core-heading">
                <h3>
                  <Icon size={18} />
                  {title}
                </h3>
                <span>{d.degree}</span>
              </div>
              <div className="core-tags">
                <span>{d.sign.element}</span>
                <span>{d.modality}</span>
                {d.house && <span>{d.house}. ev</span>}
              </div>
            </summary>
            <p>{d.text}</p>
            {d.houseText && (
              <p>
                <strong>Bu evin konuları:</strong> {d.houseText}.
              </p>
            )}
            <p className="tiny-note">
              Burç yöneticisi:{' '}
              {d.rulers
                .map((p) => `${p.name} · ${degreeLabel(p.longitude)}${p.house ? ` · ${p.house}. ev` : ''}`)
                .join(' / ')}
              {d.rulers.length > 1 ? ' (geleneksel / modern)' : ''}.
            </p>
            {kind !== 'asc' &&
              chart.aspects
                .filter(
                  (a) =>
                    a.a === (kind === 'sun' ? 'Güneş' : 'Ay') || a.b === (kind === 'sun' ? 'Güneş' : 'Ay'),
                )
                .slice(0, 3)
                .map((a, i) => (
                  <div className="natal-angle" key={i}>
                    {a.a} · {a.name} · {a.b}
                    <span>{a.orb.toFixed(2)}° orb</span>
                  </div>
                ))}
          </details>
        );
      })}
      {chart.ascendant !== null && chart.midheaven !== null && (
        <>
          <h3 className="serif space-top">Haritanın dört temel noktası</h3>
          <div className="angle-cards">
            {[
              { name: 'ASC · Yükselen', lon: chart.ascendant, text: 'Kimlik, ilk yaklaşım ve başlangıçlar' },
              {
                name: 'DSC · Alçalan',
                lon: mod(chart.ascendant + 180),
                text: 'İlişkiler, karşılaşmalar ve ortaklıklar',
              },
              {
                name: 'MC · Tepe noktası',
                lon: chart.midheaven,
                text: 'Meslek, hedefler ve toplumdaki yerin',
              },
              {
                name: 'IC · Dip noktası',
                lon: mod(chart.midheaven + 180),
                text: 'Ev, aile ve kendini güvende hissetme',
              },
            ].map((p) => (
              <div key={p.name}>
                <small>{p.name}</small>
                <strong>{degreeLabel(p.lon)}</strong>
                <p>{p.text}</p>
              </div>
            ))}
          </div>
          <p className="tiny-note">
            MC ve IC astronomik açılardır. Whole Sign sisteminde her zaman 10. ve 4. evin başlangıcıyla
            örtüşmezler.
          </p>
        </>
      )}
      {!chart.unknownTime && profile && (
        <section className="time-experiment">
          <h3>
            <Clock size={18} />
            Doğum saati yükseleni nasıl değiştirir?
          </h3>
          <p>Girilen saatin çevresinde ±30 dakikayı deneyebilirsin. Kayıtlı doğum saatin değişmez.</p>
          <label htmlFor="birth-time-test">
            Saat farkı:{' '}
            <strong>
              {minutes > 0 ? '+' : ''}
              {minutes} dakika
            </strong>
          </label>
          <input
            id="birth-time-test"
            type="range"
            min="-30"
            max="30"
            step="1"
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
          />
          <div className="time-comparison">
            <div>
              <small>GİRİLEN DOĞUM SAATİ</small>
              <strong>{chart.local}</strong>
              <span>{degreeLabel(chart.ascendant!)}</span>
            </div>
            <div>
              <small>{minutes ? 'SAAT DENEMESİ' : 'AYNI AN'}</small>
              <strong>{simulation.chart.local}</strong>
              <span>{degreeLabel(simulation.chart.ascendant!)}</span>
            </div>
          </div>
          {simulation.error && (
            <p className="notice" role="alert">
              {simulation.error} Deneme yerine girilen saat gösteriliyor.
            </p>
          )}
          <button className="button text" onClick={() => setMinutes(0)} disabled={!minutes}>
            Saati sıfırla
          </button>
        </section>
      )}
      <p className="notice">
        Bu açıklamalar astrolojik yorumlardır. Kişiliğin yalnızca burçlarına bağlı değildir; haritadaki
        yerleşimler birlikte değerlendirilir.
      </p>
      <button
        type="button"
        className="orbit-discuss"
        onClick={() => openAssistant({ topic: natalChartTopic(chart) })}
      >
        Haritamı asistanla tartış ↗
      </button>
    </div>
  );
}

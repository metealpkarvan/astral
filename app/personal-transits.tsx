'use client';
import { personalFocus, personalTransits } from '@/lib/transits';
import { openAssistant, transitsTopic } from '@/lib/assistant-bridge';
import type { Chart, Profile, Sky } from '@/lib/astrology';
import { useSky } from './use-sky';

// This panel always describes today, regardless of the Home period selector.
export function PersonalTransits({
  chart,
  initialSky,
  relationship,
}: {
  chart: Chart;
  initialSky: Sky;
  relationship?: Profile['relationship'];
}) {
  const { sky, busy, error, retry } = useSky('daily', initialSky);
  if (sky.period !== 'daily')
    return (
      <p className="notice" role="status">
        {error || 'Bugünün gezegen konumları hesaplanıyor…'}
        {error && (
          <button className="editorial-link" onClick={retry}>
            Yeniden dene ↗
          </button>
        )}
      </p>
    );
  return (
    <>
      <h3 className="serif space-top" style={{ fontSize: 27 }}>
        Gökyüzü ve kişisel haritan
      </h3>
      {error && (
        <p className="notice" role="status">
          {error} Son yüklenen günlük hesap gösteriliyor.{' '}
          <button className="editorial-link" onClick={retry} disabled={busy}>
            Yeniden dene ↗
          </button>
        </p>
      )}
      <p className="natal-copy">{personalFocus(chart, sky)}</p>
      <button
        type="button"
        className="orbit-discuss"
        onClick={() => openAssistant({ topic: transitsTopic(chart, sky) })}
      >
        Bugünkü transitleri asistanla tartış ↗
      </button>
      {relationship && relationship !== 'unspecified' && (
        <p className="notice">
          {['single', 'no_relationship', 'platonic'].includes(relationship)
            ? 'İlişkiler için düşünme odağın: Yakınlık kurarken hangi ihtiyaçlarımı açıkça ifade etmek istiyorum?'
            : 'İlişkiler için düşünme odağın: Kendi alanımla karşılıklı ihtiyaçlarımız arasındaki dengeyi nasıl kuruyorum?'}
        </p>
      )}
      {personalTransits(chart, sky).map((t) => (
        <details className="av-row" key={`${t.transit}:${t.natal}:${t.aspect}`}>
          <summary>
            <span className="mono-label">
              {t.aspect} · {t.orb.toFixed(2)}° orb
            </span>
            <b>
              {t.transit} · Doğum {t.natal}
            </b>
          </summary>
          <p>{t.text}</p>
        </details>
      ))}
      <p className="notice">
        {new Date(sky.sampleDate).toLocaleDateString('tr-TR', {
          timeZone: 'Europe/Istanbul',
          day: 'numeric',
          month: 'long',
        })}{' '}
        · İstanbul saatiyle 12:00 konumları. En yakın altı transit, 3° orb ile gösterilir.{' '}
        {chart.unknownTime
          ? 'Doğum saati bilinmediği için yaklaşık doğum Ayına yapılan açılar bu özete katılmaz.'
          : 'Gezegenlerin ev ve yükselen geçişleri bu özetin kapsamında değildir.'}
      </p>
    </>
  );
}

'use client';
import { useState, useEffect } from 'react';
import { CalendarPlus, Check, ChevronDown, ChevronLeft, ChevronRight, Copy } from 'lucide-react';
import { degreeLabel, signs, type Chart } from '@/lib/astrology';
import { eventTime, eventsInMonth, eventRange, highlightedEvent, type SkyEvent } from '@/lib/sky-events';
import { eventReading } from '@/lib/event-reading';
import { openAssistant } from '@/lib/assistant-bridge';

function Disc({ event }: { event: SkyEvent }) {
  const dark = ['new', 'solar', 'lunar'].includes(event.kind);
  return (
    <svg className="astro-disc" viewBox="0 0 56 56" aria-hidden="true">
      <circle cx="28" cy="28" r="25" fill="none" stroke="currentColor" strokeDasharray="1 4.24" />
      <circle cx="28" cy="28" r="19" fill={dark ? '#161616' : 'currentColor'} stroke="currentColor" />
      {event.body === 'Ay' && event.kind !== 'lunar' && event.kind !== 'new' ? (
        <>
          {[
            [20, 19, 4],
            [31, 25, 2],
            [23, 34, 6],
            [37, 17, 2.5],
            [38, 34, 3],
            [27, 14, 1],
            [19, 26, 1.8],
            [33, 41, 2],
          ].map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} fill="#5f523e" opacity={0.22} />
          ))}
          {['first', 'last'].includes(event.kind) && (
            <path d={'M28 9A19 19 0 0 ' + (event.kind === 'first' ? 0 : 1) + ' 28 47Z'} fill="#191919" />
          )}
        </>
      ) : dark ? (
        <circle cx="28" cy="28" r="22" stroke="currentColor" opacity=".32" fill="none" />
      ) : (
        <text x="28" y="35" textAnchor="middle" fill="#211f1b" fontSize="21">
          {signs[event.sign].glyph}
        </text>
      )}
    </svg>
  );
}
function fromLink() {
  if (typeof window === 'undefined') return null;
  const value = new URLSearchParams(location.search).get('olay');
  const match = value?.match(/-(20\d\d)(0[1-9]|1[0-2])\d\d$/);
  if (!match) return null;
  return eventsInMonth(match[1] + '-' + match[2]).find((e) => e.id === value) ?? null;
}
const feed = 'astral-inky.vercel.app/api/gokyuzu.ics';
export function EventGuide({ chart, initialTime }: { chart: Chart | null; initialTime: number }) {
  const [now, setNow] = useState(initialTime);
  const [picked, pick] = useState<SkyEvent | null>(null);
  const [expanded, expand] = useState(!!picked);
  const [copy, setCopy] = useState('');
  const today = eventTime(now);
  const nearby = eventRange(now);
  const focus = highlightedEvent(nearby, now);
  const selected = picked ?? focus;
  const at = eventTime(selected.at);
  const [view, setView] = useState<string | null>(null);
  const visibleMonth = view ?? at.toFormat('yyyy-MM');
  const viewed = eventTime(eventTimeFromMonth(visibleMonth));
  const entries = eventsInMonth(visibleMonth);
  const reading = eventReading(selected, chart);
  const isEclipse = ['solar', 'lunar'].includes(selected.kind);
  const diff = at.startOf('day').diff(today.startOf('day'), 'days').days;
  const when =
    diff === 0 ? 'Bugün' : diff === 1 ? 'Yarın' : diff === -1 ? 'Dün' : diff < 0 ? 'Geçmiş' : 'Yaklaşan';
  const label = at.toFormat('d MMMM yyyy · HH:mm');
  const tag = reading.house ? reading.house + '. ev · ' + reading.focus : reading.focus;
  useEffect(() => {
    let activeDay = eventTime(Date.now()).toISODate();
    const refresh = () => {
      const time = Date.now(),
        day = eventTime(time).toISODate();
      if (day !== activeDay) {
        activeDay = day;
        select(null);
      }
      setNow(time);
    };
    // URL-only state is unavailable to the server. Read it after hydration.
    const frame = requestAnimationFrame(() => {
      const linked = fromLink();
      if (linked) {
        pick(linked);
        expand(true);
      }
      refresh();
    });
    const timer = setInterval(refresh, 60000);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  function select(value: SkyEvent | null) {
    pick(value);
    setView(null);
    if (location.search.includes('olay=')) {
      const u = new URL(location.href);
      u.searchParams.delete('olay');
      history.replaceState(history.state, '', u);
    }
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText('https://' + feed);
      setCopy('Kopyalandı');
    } catch {
      setCopy('https://' + feed);
    }
  }
  return (
    <section className="astro-events" aria-label="Gökyüzü takvimi">
      <button
        className="astro-feature"
        type="button"
        aria-expanded={expanded}
        onClick={() => {
          if (expanded) select(null);
          expand(!expanded);
        }}
      >
        <Disc event={selected} />
        <span>
          <small>
            {when} · {at.toFormat('d MMMM')}
            {at.year !== today.year ? ' ' + at.year : ''} · {at.toFormat('HH:mm')}
          </small>
          <strong>{selected.title}</strong>
        </span>
        <ChevronDown className={expanded ? 'turn' : ''} size={18} />
      </button>
      {expanded && (
        <div className="astro-open">
          <article key={selected.id} aria-live="polite">
            <small>{chart ? 'Sana özel · ' + reading.focus : 'Genel yorum'}</small>
            <p>{reading.personal || reading.generalText}</p>
            {!chart && <a href="#chart">Kişisel yorum için haritanı hesapla ↗</a>}
            <details>
              <summary>Bu olay ne anlama geliyor?</summary>
              {chart && <p>{reading.generalText}</p>}
              <p>
                {selected.body} · {degreeLabel(selected.longitude)}
                {reading.house ? ' · ' + reading.house + '. ev' : ''}
                {reading.aspect && (
                  <>
                    {' '}
                    · {reading.aspect.name} ile {reading.aspect.relation} (
                    {reading.aspect.orb.toFixed(1).replace('.', ',')}° fark)
                  </>
                )}
              </p>
              {isEclipse && (
                <p>
                  Saat, tutulmanın dünya genelinde en güçlü olduğu anı gösterir. Bulunduğun yerden
                  görünmeyebilir.
                </p>
              )}
              <p>
                {chart &&
                  (reading.house
                    ? 'Yükselen burcuna göre bütün burç evleri kullanıldı. '
                    : 'Doğum saati olmadığı için Güneş burcun temel alındı. Ay burcun ve evler hesaba katılmadı. ')}
                Saatler Türkiye saatine göre yaklaşık hesaplanır. Yorumlar semboliktir.
              </p>
            </details>
            <button
              className="orbit-discuss"
              type="button"
              onClick={() =>
                openAssistant({
                  topic: {
                    kind: 'event',
                    title: selected.title,
                    summary: [
                      label + ' Türkiye saati',
                      selected.title,
                      degreeLabel(selected.longitude),
                      reading.generalText,
                      chart ? 'Kişisel bölüm' : '',
                      tag,
                      reading.personal,
                      reading.aspect ? reading.aspect.name + ' ile ' + reading.aspect.relation + ' açı' : '',
                    ]
                      .filter(Boolean)
                      .join('\n'),
                  },
                })
              }
            >
              Asistanla yorumla ↗
            </button>
          </article>
          <div className="astro-cal">
            <small>Gökyüzü takvimi</small>
            <div className="astro-month">
              <button
                aria-label="Önceki ay"
                onClick={() => setView(viewed.minus({ months: 1 }).toFormat('yyyy-MM'))}
              >
                <ChevronLeft size={17} />
              </button>
              <strong aria-live="polite">{viewed.toFormat('MMMM yyyy')}</strong>
              <button
                aria-label="Sonraki ay"
                onClick={() => setView(viewed.plus({ months: 1 }).toFormat('yyyy-MM'))}
              >
                <ChevronRight size={17} />
              </button>
            </div>
            {entries.map((e) => (
              <button
                key={e.id}
                aria-pressed={selected.id === e.id}
                className="astro-row"
                onClick={(ev) => {
                  select(e);
                  ev.currentTarget
                    .closest('section')
                    ?.querySelector<HTMLButtonElement>('.astro-feature')
                    ?.focus({ preventScroll: true });
                  ev.currentTarget.closest('section')?.scrollIntoView({ block: 'start' });
                }}
              >
                <time dateTime={new Date(e.at).toISOString()}>{eventTime(e.at).toFormat('dd MMM')}</time>
                <span>{e.title}</span>
                <ChevronRight size={14} />
              </button>
            ))}
            {(picked || view) && (
              <button
                className="astro-today"
                onClick={(ev) => {
                  select(null);
                  ev.currentTarget.closest('section')?.scrollIntoView({ block: 'start' });
                }}
              >
                Bugüne dön ↑
              </button>
            )}
            <a className="astro-sync" href={'webcal://' + feed}>
              <CalendarPlus size={17} /> Takvime abone ol
            </a>
            <p>
              Dolunaylar, yeni aylar, tutulmalar, mevsim geçişleri ve retro tarihleri otomatik yenilenir.
              Kişisel yorumların Astral’da kalır.
            </p>
            <button className="astro-copy" onClick={copyLink}>
              {copy === 'Kopyalandı' ? <Check size={14} /> : <Copy size={14} />}
              {copy || 'Takvim bağlantısını kopyala'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
function eventTimeFromMonth(month: string) {
  return Date.parse(month + '-01T12:00:00+03:00');
}

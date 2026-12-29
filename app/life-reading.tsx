'use client';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Download, Share2 } from 'lucide-react';
import { DateTime } from 'luxon';
import { calculateChart, positionsAt, profileSchema, signs, zodiac, type Profile } from '@/lib/astrology';
import { coreReading } from '@/lib/natal-details';
import {
  periodText,
  ageAt,
  lifeTimeline,
  lords,
  range,
  themes,
  topics,
  zone,
  type Reading,
  type Window,
} from '@/lib/life-timeline';
import { systems } from '@/lib/life-systems';
import { areaGuide, questions } from '@/lib/life-guide';
import { ProfileForm } from './forms';
import { ChartWheel } from './chart-wheel';
import { LifeChart, TimelinePlot } from './life-charts';
import { Letters, Ask } from './life-interactions';
import {
  lifeAreaTopic,
  lifePeriodTopic,
  lifeSummaryTopic,
  lifeSystemsTopic,
  openAssistant,
} from '@/lib/assistant-bridge';
import { toast } from 'sonner';

type Props = {
  onActiveProfile: (profile: Profile | null) => void;
  profile: Profile | null;
  userId?: string;
  saved: boolean;
  onAuth: () => void;
};
const sections = [
  'Özet',
  'Geçmiş',
  'Gelecek',
  'Çizelge',
  'Yaşam alanları',
  'Harita',
  'Sorular',
  'Yedi sistem',
  'Semboller',
  'Mektuplar',
  'Soru sor',
];
const localKey = 'astral.guest.reading.v1';
function tickKey(p: Profile, birth: number, owner?: string) {
  const fingerprint = Array.from([birth, p.firstName, p.latitude, p.longitude].join('|')).reduce(
    (n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619),
    2166136261,
  );
  return 'astral.ticks.' + (owner || 'guest') + '.' + fingerprint;
}
function restore() {
  try {
    const item = JSON.parse(localStorage.getItem(localKey) || 'null');
    if (!item || typeof item.lastName !== 'string') return null;
    const valid = profileSchema.parse({ ...item, lastName: item.lastName || '—' });
    calculateChart(valid);
    return { ...valid, lastName: item.lastName };
  } catch {
    return null;
  }
}
function Preview({ form }: { form: Partial<Profile> }) {
  const [today] = useState(() => new Date());
  const date = form.birthDate && form.birthDate.length === 10 ? new Date(form.birthDate + 'T12:00Z') : today;
  const valid = date.getFullYear() >= 1900 && date.getFullYear() <= today.getFullYear();
  let positions = positionsAt(valid ? date : today);
  let ascendant = null;
  if (form.latitude !== undefined && form.longitude !== undefined && form.birthDate && form.timezone) {
    try {
      const chart = calculateChart(form as Profile);
      positions = chart.positions;
      ascendant = chart.ascendant;
    } catch {
      /* The form shows validation once the entry is complete. */
    }
  }
  return (
    <div className="life-preview">
      <ChartWheel positions={positions} ascendant={ascendant} />
      <small>{valid && form.birthDate ? 'Doğum günü önizlemesi' : 'Şu anki gökyüzü'}</small>
    </div>
  );
}
export default function LifeReading(props: Props) {
  const [person, setPerson] = useState<Profile | null>(
    () => props.profile ?? (props.userId ? null : restore()),
  );
  const [editing, setEditing] = useState(!person);
  const [form, setForm] = useState<Partial<Profile>>({});
  const [remember, setRemember] = useState(() => !props.userId && !!person && !props.profile);
  const [day, setDay] = useState(() => DateTime.now().setZone(zone).toISODate()!);
  useEffect(() => {
    const check = () => setDay(DateTime.now().setZone(zone).toISODate()!);
    const timer = setInterval(check, 60000);
    window.addEventListener('pageshow', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pageshow', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  const reading = useMemo(
    () =>
      person
        ? lifeTimeline(
            person,
            Math.max(DateTime.fromISO(day, { zone }).toMillis(), Date.parse(calculateChart(person).utc)),
          )
        : null,
    [person, day],
  );
  const { onActiveProfile } = props;
  useEffect(() => {
    onActiveProfile(editing ? null : person);
    return () => onActiveProfile(null);
  }, [editing, onActiveProfile, person]);
  function forget() {
    try {
      if (person && reading) localStorage.removeItem(tickKey(person, reading.birth));
      localStorage.removeItem(localKey);
      setRemember(false);
    } catch {
      toast.error('Cihaz kaydı silinemedi.');
    }
  }
  function change(next: Profile | null) {
    setPerson(next);
    setEditing(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (!next) setRemember(false);
  }
  if (editing || !reading || !person)
    return (
      <div className="life life-setup">
        <div>
          <span className="mono-label">YAŞAM REHBERİ</span>
          <h1>Hayatının dönüm noktaları.</h1>
          <p>
            Doğduğun gökyüzünden bugüne uzanan dönemleri keşfet. Ardından aşk, iş ve ev hayatında önüne çıkan
            yıllara göz at.
          </p>
          <Preview form={form} />
        </div>
        <div>
          {(person || props.profile) && (
            <button
              className="life-link"
              onClick={() => {
                setPerson(person || props.profile);
                setEditing(false);
              }}
            >
              <ArrowLeft size={16} /> Rehbere dön
            </button>
          )}
          <ProfileForm
            readingMode
            profile={person}
            onPreview={setForm}
            onCalculate={(_, p) => {
              if (!props.userId && remember) {
                try {
                  localStorage.setItem(localKey, JSON.stringify(p));
                } catch {
                  toast.error('Rehber hazır, ancak bu cihazda saklanamadı.');
                }
              } else if (!props.userId && !remember && person && restore()) forget();
              setPerson(p);
              setEditing(false);
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
          />
          {!props.userId && (
            <label className="life-check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Doğum bilgilerimi bu cihazda hatırla
            </label>
          )}
          {props.profile && (
            <p className="life-muted">Burada yaptığın denemeler hesap profilini değiştirmez.</p>
          )}
        </div>
      </div>
    );
  return (
    <Report
      key={JSON.stringify(person)}
      p={person}
      r={reading}
      owner={props.userId}
      saved={props.saved && person === props.profile}
      onAuth={props.onAuth}
      edit={() => change(person)}
      another={() => change(null)}
      forget={
        !props.userId && remember
          ? () => {
              forget();
              change(null);
            }
          : undefined
      }
      reset={props.profile && person !== props.profile ? () => setPerson(props.profile) : undefined}
    />
  );
}

function Report({
  p,
  r,
  owner,
  saved,
  edit,
  another,
  forget,
  reset,
  onAuth,
}: {
  p: Profile;
  r: Reading;
  owner?: string;
  saved: boolean;
  edit: () => void;
  another: () => void;
  forget?(): void;
  reset?(): void;
  onAuth: () => void;
}) {
  const [tab, setTab] = useState(0);
  const [extras, setExtras] = useState<number[]>([]);
  const [filter, setFilter] = useState(-1);
  const [question, setQuestion] = useState('');
  const [exporting, setExporting] = useState(false);
  const data = useMemo(() => systems(p, r), [p, r]);
  const adult = ageAt(p, r.now) >= 18;
  const visible = [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11, ...(adult ? extras : [])];
  const future = r.windows.filter((w) => w.end > r.now && visible.includes(w.topic));
  const matches = future.filter((w) => filter < 0 || w.topic === filter);
  const list = questions(r, visible);
  const sun = r.chart.positions[0];
  const current = r.current;
  const next =
    future.find((w) => w.start > r.now && w.source.startsWith('Jüpiter ve Satürn')) ??
    future.find((w) => w.start > r.now && w.kind === 'açılım');
  const last = r.periods.filter((x) => x.end <= r.now).at(-1);
  const openings = new Map<number, Set<string>>();
  for (const w of future) {
    if (w.kind !== 'açılım') continue;
    const year = DateTime.fromMillis(w.start, { zone }).year;
    if (!openings.has(year)) openings.set(year, new Set());
    openings.get(year)!.add(topics[w.topic][0]);
  }
  const years = data.years.map((y) => ({ ...y, areas: [...(openings.get(y.year) ?? [])] }));
  const [chosen, setChosen] = useState<number | null>(null);
  const peak = years.reduce((best, y) => (y.areas.length > best.areas.length ? y : best));
  const selected = years.find((y) => y.year === chosen) ?? peak;
  const forecastGroups = new Map<number, Window[]>();
  for (const w of matches) {
    const year = w.start <= r.now ? 0 : DateTime.fromMillis(w.start, { zone }).year;
    if (!forecastGroups.has(year)) forecastGroups.set(year, []);
    forecastGroups.get(year)!.push(w);
  }
  function go(i: number) {
    setTab(i);
    const bar = document.querySelector<HTMLElement>('.life-nav');
    const item = bar?.querySelectorAll('button')[i];
    if (bar && item) {
      const offset = item.getBoundingClientRect().left - bar.getBoundingClientRect().left;
      bar.scrollTo({
        left: bar.scrollLeft + offset - (bar.clientWidth - item.offsetWidth) / 2,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    requestAnimationFrame(() => document.getElementById('life-result')?.focus({ preventScroll: true }));
  }
  function ask(text: string) {
    setQuestion(text);
    go(10);
  }
  async function output(kind: 'card' | 'pdf') {
    setExporting(true);
    try {
      const exporter = await import('./life-export');
      if (kind === 'card')
        await exporter.shareCard(
          data.list[0].title,
          current ? themes[current.minor][0] : signs[sun.sign].theme,
        );
      else await exporter.downloadReport(p, r, data, visible, list);
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError'))
        toast.error('Dosya hazırlanamadı. Yeniden deneyebilirsin.');
    } finally {
      setExporting(false);
    }
  }
  return (
    <article className="life">
      <header className="life-top">
        <button onClick={edit}>Bilgileri düzenle</button>
        <span>YAŞAM REHBERİ</span>
      </header>
      <nav aria-label="Yaşam rehberi bölümleri" className="life-nav">
        {sections.map((title, i) => (
          <button key={title} aria-current={tab === i ? 'page' : undefined} onClick={() => go(i)}>
            {title}
          </button>
        ))}
      </nav>
      <section key={tab} id="life-result" tabIndex={-1}>
        {tab !== 0 && (
          <>
            <span className="mono-label">
              {p.firstName} · {data.list[0].title}
            </span>
            <h2>{sections[tab]}</h2>
          </>
        )}
        {tab === 0 && (
          <>
            <div className="life-intro">
              <span className="mono-label">{data.list[0].title}</span>
              <h1>{p.firstName}, şu an hayatında ne öne çıkıyor?</h1>
              <p>
                {current ? periodText(p, current, r.now) : coreReading('sun', sun.longitude, r.chart).text}
              </p>
            </div>
            <div className="life-actions">
              <button disabled={exporting} onClick={() => output('pdf')}>
                <Download size={16} /> {exporting ? 'Hazırlanıyor…' : 'PDF indir'}
              </button>
              <button disabled={exporting} onClick={() => output('card')}>
                <Share2 size={16} /> Kart paylaş
              </button>
            </div>
            <figure className="av-years">
              <figcaption>
                <span className="mono-label">Önündeki altı yıl</span>
                <h3>Yeni dönemler</h3>
                <small>Sütunlar, her yıl kaç yaşam alanında yeni bir açılım olduğunu gösteriyor.</small>
              </figcaption>
              <div className="av-bars" role="group" aria-label="İncelemek istediğin yılı seç">
                {years.map((y) => (
                  <button
                    key={y.year}
                    aria-label={y.year + ' · ' + y.areas.length + ' yaşam alanı'}
                    aria-pressed={y === selected}
                    onClick={() => setChosen(y.year)}
                  >
                    <strong>{y.areas.length}</strong>
                    <i
                      style={{
                        height: Math.round((96 * y.areas.length) / Math.max(1, peak.areas.length)) + 'px',
                      }}
                    />
                    <span>{y.year}</span>
                  </button>
                ))}
              </div>
              <div className="av-year-copy" aria-live="polite">
                <strong>
                  {selected.year} · {selected.title}
                </strong>
                <small>{selected.areas.join(' · ') || 'Yeni bir başlangıç görünmüyor.'}</small>
              </div>
              <button className="life-link" onClick={() => go(7)}>
                Yılın göstergelerini karşılaştır ↗
              </button>
            </figure>
            {r.boundaries.map((boundary) => (
              <details key={boundary.system}>
                <summary>
                  {boundary.system} yükseleni · {boundary.minute} dakika farkla
                </summary>
                <p>
                  {boundary.minute} dakika {boundary.direction < 0 ? 'önce' : 'sonra'} doğmuş olsaydın
                  yükselenin {signs[zodiac(boundary.alternate).sign].name} olurdu.
                </p>
                {[boundary.original, boundary.alternate].map((lon) => (
                  <p key={lon}>
                    <b>{signs[zodiac(lon).sign].name}</b> · {coreReading('asc', lon, r.chart).text}
                  </p>
                ))}
                <button className="life-link" onClick={edit}>
                  Saati kontrol et ↗
                </button>
              </details>
            ))}
            <div className="life-overview">
              {last && (
                <Jump
                  title="Geride kalan dönem"
                  subtitle={range(last)}
                  body={themes[last.minor][0] + ' · ' + lords[last.major] + ' / ' + lords[last.minor]}
                  onClick={() => go(1)}
                />
              )}
              {current && (
                <Jump
                  title="Şimdi"
                  subtitle={themes[current.minor][0]}
                  body={lords[current.major] + ' / ' + lords[current.minor] + ' · ' + range(current)}
                  onClick={() => go(3)}
                />
              )}
              {next && (
                <Jump
                  title="Sırada"
                  subtitle={topics[next.topic][0] + ' · ' + range(next)}
                  body={next.kind}
                  onClick={() => {
                    setFilter(next.topic);
                    go(2);
                  }}
                />
              )}
              {[9, 4].map((i) => (
                <Jump
                  key={i}
                  title={topics[i][0]}
                  subtitle={areaGuide(r, i).planet}
                  body={topics[i][2]}
                  onClick={() => {
                    setFilter(i);
                    go(4);
                  }}
                />
              ))}
            </div>
            <div className="orbit-discuss-row">
              <button className="life-link" onClick={() => ask('')}>
                Rehberine bir soru sor ↗
              </button>
              <button
                type="button"
                className="orbit-discuss"
                onClick={() => openAssistant({ topic: lifeSummaryTopic(r, visible) })}
              >
                Asistanla tartış ↗
              </button>
            </div>
          </>
        )}
        {r.chart.unknownTime && (
          <p className="notice">
            Saat bilinmediği için yükselen, evler ve Ay’a bağlı dönemler gösterilmiyor. Zaman çizelgesinde
            Güneş burcun referans alındı.
          </p>
        )}
        {(tab === 2 || tab === 4) && (
          <>
            <div className="life-options">
              <button aria-pressed={filter === -1} onClick={() => setFilter(-1)}>
                Tümü
              </button>
              {visible.map((i) => (
                <button key={i} aria-pressed={filter === i} onClick={() => setFilter(i)}>
                  {topics[i][0]}
                </button>
              ))}
            </div>
            {adult && (
              <div className="life-options">
                <small>İsteğe bağlı</small>
                {[6, 12].map((i) => (
                  <label key={i} className="life-check">
                    <input
                      type="checkbox"
                      checked={extras.includes(i)}
                      onChange={(e) => {
                        setExtras(e.target.checked ? [...extras, i] : extras.filter((x) => x !== i));
                        if (filter === i) setFilter(-1);
                      }}
                    />
                    {topics[i][0]}
                  </label>
                ))}
              </div>
            )}
          </>
        )}
        {tab === 1 && <Past p={p} r={r} owner={owner} visible={visible} ask={ask} />}
        {tab === 2 && (
          <div>
            {matches.length === 0 && (
              <p>Bu başlık için çizelgenin kapsadığı yıllarda yeni bir dönem bulunmuyor.</p>
            )}
            {[...forecastGroups].map(([year, windows]) => (
              <details
                key={filter + '-' + year}
                className="av-forecast"
                open={year === 0 || windows.length === matches.length}
              >
                <summary>
                  {year || 'Devam edenler'} <span>· {windows.length} dönem</span>
                </summary>
                {windows.map((w) => (
                  <Forecast
                    key={w.source + w.start + w.topic + w.text}
                    w={w}
                    p={p}
                    r={r}
                    visible={visible}
                    ask={ask}
                  />
                ))}
              </details>
            ))}
          </div>
        )}
        {tab === 3 && (
          <>
            <TimelinePlot r={r} visible={visible} />
            {r.periods.length > 0 && (
              <details>
                <summary>Tüm ana ve alt dönemler</summary>
                <table className="av-system-table">
                  <thead>
                    <tr>
                      <th>Dönem</th>
                      <th>Ana ve alt dönem</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.periods.map((s) => (
                      <tr key={s.start}>
                        <th scope="row">{range(s)}</th>
                        <td>
                          {lords[s.major]} / {lords[s.minor]}
                          <small>{themes[s.minor][0]}</small>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            )}
          </>
        )}
        {tab === 4 &&
          visible
            .filter((i) => filter === -1 || filter === i)
            .map((i) => {
              const a = areaGuide(r, i);
              return (
                <details key={i + ':' + filter} open={filter === i}>
                  <summary>
                    {topics[i][0]} · {a.planet}
                  </summary>
                  <p>{a.intro}</p>
                  {[a.past, a.current, a.next].map(
                    (w, j) =>
                      w && (
                        <div key={j}>
                          <h4>
                            {['Geçmiş', 'Şu an', 'Sırada'][j]} · {range(w)}
                          </h4>
                          <p>{w.text}</p>
                        </div>
                      ),
                  )}
                  <p>
                    <b>Sana uygun bir adım</b> · {topics[i][2]}
                  </p>
                  <button
                    type="button"
                    className="orbit-discuss"
                    onClick={() => openAssistant({ topic: lifeAreaTopic(topics[i][0], a) })}
                  >
                    Bu alanı asistanla tartış ↗
                  </button>
                </details>
              );
            })}
        {tab === 5 && <LifeChart r={r} />}
        {tab === 6 &&
          list.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
              <button
                type="button"
                className="orbit-discuss"
                onClick={() =>
                  openAssistant({
                    question: q,
                    topic: lifeSummaryTopic(r, visible, {
                      title: 'Yaşam Rehberi · ' + q.slice(0, 48),
                      focus: q,
                      localAnswer: a,
                    }),
                  })
                }
              >
                Bu soruyu asistanla tartış ↗
              </button>
            </details>
          ))}
        {tab === 7 && (
          <>
            <div className="av-system-years">
              <label>
                Yıl seç
                <select value={selected.year} onChange={(e) => setChosen(Number(e.target.value))}>
                  {years.map((y) => (
                    <option key={y.year} value={y.year}>
                      {y.year}
                    </option>
                  ))}
                </select>
              </label>
              <h3>{selected.title}</h3>
              <small>
                {selected.age} yaşına giriyorsun. Yıl ortasında eşit ağırlık kazanan temalar birlikte
                gösterilir.
              </small>
              <table className="av-system-table">
                <thead>
                  <tr>
                    <th>Gösterge</th>
                    <th>Tema</th>
                  </tr>
                </thead>
                <tbody>
                  {selected.votes.map((v) => (
                    <tr key={v.name}>
                      <th scope="row">
                        {v.name}
                        <small>{v.reason}</small>
                      </th>
                      <td>
                        <i style={{ background: ['#a4c9a4', '#d9c199', '#b7b5e5', '#80b6c2'][v.phase] }} />
                        {v.label}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <h3>Doğum haritanın yedi yorumu</h3>
            {data.list.map((x) => (
              <details key={x.name}>
                <summary>
                  <small>{x.name}</small>
                  {x.title}
                </summary>
                <p>{x.copy}</p>
                <small>{x.detail}</small>
              </details>
            ))}
            <details>
              <summary>Ortak ve farklı yönlerin</summary>
              {data.groups.map((g) => (
                <p key={g.name}>
                  <b>{g.name}</b> · {g.members.join(', ')}
                </p>
              ))}
            </details>
            <button
              type="button"
              className="orbit-discuss"
              onClick={() => openAssistant({ topic: lifeSystemsTopic(data) })}
            >
              Bu karşılaştırmayı asistanla tartış ↗
            </button>
          </>
        )}
        {tab === 8 && (
          <>
            <p>
              Vedik {p.birthTime ? 'yükseleninin' : 'Güneş burcunun'} yöneticisi {data.ruler} ile
              ilişkilendirilen simgeler ve doğum tarihinden gelen sayılar.
            </p>
            {data.lucky.map((value, i) => (
              <div key={i} className="life-row">
                <small>{['Gün', 'Renk', 'Sayılar', 'Taş', 'Küçük bir alışkanlık'][i]}</small>
                <h3>{value}</h3>
              </div>
            ))}
          </>
        )}
        {tab === 9 && <Letters r={r} signedIn={!!owner} saved={saved} adult={adult} onAuth={onAuth} />}
        {tab === 10 && <Ask r={r} visible={visible} initial={question} signedIn={!!owner} />}
      </section>
      <div className="life-bottom">
        {tab < sections.length - 1 && (
          <button className="deep-button" onClick={() => go(tab + 1)}>
            Sonraki bölüm · {sections[tab + 1]} →
          </button>
        )}
        <details>
          <summary>Bu rehber nasıl hesaplandı?</summary>
          <p>
            Batı haritasında tropikal zodyak, Vedik görünümde yaklaşık Lahiri farkı (
            {r.vedic.offset.toFixed(2)}°) ve tam burç evleri kullanılır. Ay’ın 27 konaktan hangisinde olduğu
            ve o konağın ne kadarını geçtiği, 120 yıllık Vimşottari dizisinin başlangıcını belirler. Bir yıl
            365,25 gün kabul edilir.
          </p>
          <p>
            Çizelge, doğumdan itibaren Jüpiter ve Satürn’ün her ayın ortasındaki konumunu izler. Jüpiter ve
            Satürn aynı evi etkilediğinde ortak bir dönem vurgulanır. Geri harekette aynı konu yeniden
            belirebilir. Tarihler yaklaşık, yorumlar semboliktir. Yedi sistemin benzerlikleri Astral’in tema
            eşleştirmelerine dayanır. Altı yıllık karşılaştırmada Maya ve Myanmar gün simgeleri oy kullanmaz.
          </p>
        </details>
        <button className="life-link" onClick={another}>
          Başka biri için oluştur ↗
        </button>
        {reset && (
          <button className="life-link" onClick={reset}>
            Kendi rehberime dön
          </button>
        )}
        {forget && (
          <button className="life-link" onClick={forget}>
            Bu cihazdaki doğum bilgilerini sil
          </button>
        )}
        {process.env.NEXT_PUBLIC_SUPPORT_URL?.startsWith('https://') && (
          <a
            className="life-link"
            href={process.env.NEXT_PUBLIC_SUPPORT_URL}
            target="_blank"
            rel="noreferrer"
          >
            Astral’e destek ol ↗
          </a>
        )}
      </div>
    </article>
  );
}
function Jump({
  title,
  subtitle,
  body,
  onClick,
}: {
  title: string;
  subtitle: string;
  body: string;
  onClick: () => void;
}) {
  return (
    <button className="life-row" onClick={onClick}>
      <span className="mono-label">{title}</span>
      <ArrowUpRight size={17} />
      <strong>{subtitle}</strong>
      <span>{body}</span>
    </button>
  );
}
function Forecast({
  w,
  p,
  r,
  visible,
  ask,
}: {
  w: Window;
  p: Profile;
  r: Reading;
  visible: number[];
  ask: (q: string) => void;
}) {
  const start = Math.max(r.now, w.start);
  const label = topics[w.topic][0];
  return (
    <details>
      <summary>
        <small>
          {w.start <= r.now ? 'Şu an · ' : ''}
          {range(w)} · {ageAt(p, start)} yaş
        </small>
        {label} · {w.kind}
      </summary>
      <p>{w.text}</p>
      <small>{w.source}</small>
      <div className="orbit-discuss-row">
        <button
          className="life-link"
          onClick={() => ask(DateTime.fromMillis(start, { zone }).year + ' ' + label)}
        >
          Bu dönemi sor ↗
        </button>
        <button
          type="button"
          className="orbit-discuss"
          onClick={() =>
            openAssistant({
              question:
                DateTime.fromMillis(start, { zone }).year + ' ' + label + ' dönemimi değerlendirir misin?',
              topic: lifePeriodTopic(label, range(w), w.source, w.text, r, visible),
            })
          }
        >
          Asistanla tartış ↗
        </button>
      </div>
    </details>
  );
}
function Past({
  p,
  r,
  owner,
  visible,
  ask,
}: {
  p: Profile;
  r: Reading;
  owner?: string;
  visible: number[];
  ask: (q: string) => void;
}) {
  const key = tickKey(p, r.birth, owner);
  const [checked, setChecked] = useState<string[]>(() => {
    try {
      const items = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(items) ? items : [];
    } catch {
      return [];
    }
  });
  const entries = [
    ...r.periods
      .filter((s) => s.end <= r.now)
      .map((s) => ({
        ...s,
        title: themes[s.minor][0],
        text: periodText(p, s, r.now),
        source: lords[s.major] + ' / ' + lords[s.minor],
      })),
    ...r.windows
      .filter((w) => w.end <= r.now && w.topic !== 6 && w.topic !== 12 && w.end - w.start >= 80 * 86400000)
      .map((w) => ({ ...w, title: topics[w.topic][0], text: w.text })),
  ].sort((a, b) => a.start - b.start);
  const eligible = entries.filter((s) => ageAt(p, s.start) >= 5);
  function save(next: string[]) {
    setChecked(next);
    try {
      if (next.length) localStorage.setItem(key, JSON.stringify(next));
      else localStorage.removeItem(key);
    } catch {
      toast.error('İşaretlerin yalnızca bu sayfa açıkken saklanabilir.');
    }
  }
  return (
    <>
      <p>Hatırladığın dönemlerden sana uyanları işaretle. Seçimlerin yalnızca bu cihazda saklanır.</p>
      <p role="status">
        {eligible.filter((e) => checked.includes(e.start + e.source + e.title)).length} / {eligible.length}{' '}
        işaretli
      </p>
      {[0, 5, 12, 18, 25, 35, 45, 55, 65, 75, 85, 95].map((age, i, limits) => {
        const rows = entries.filter(
          (s) => ageAt(p, s.start) >= age && ageAt(p, s.start) < (limits[i + 1] ?? Infinity),
        );
        if (!rows.length) return null;
        return (
          <details key={age}>
            <summary>
              {['İlk yıllar', 'Okul yılları', 'Ergenlik'][i] ?? age + ' yaşından itibaren'} · {rows.length}{' '}
              dönem
            </summary>
            {rows.map((e) => {
              const id = e.start + e.source + e.title;
              return (
                <div key={id} className="life-row">
                  <label className="life-check">
                    {age >= 5 && (
                      <input
                        type="checkbox"
                        checked={checked.includes(id)}
                        onChange={(v) =>
                          save(v.target.checked ? [...checked, id] : checked.filter((x) => x !== id))
                        }
                      />
                    )}
                    <b>
                      {range(e)} · {e.title}
                    </b>
                  </label>
                  <p>{e.text}</p>
                  <small>{e.source}</small>
                  <div className="orbit-discuss-row">
                    <button
                      className="life-link"
                      onClick={() =>
                        ask(DateTime.fromMillis(e.start, { zone }).year + ' yılında ne öne çıktı?')
                      }
                    >
                      O yılı sor ↗
                    </button>
                    <button
                      type="button"
                      className="orbit-discuss"
                      onClick={() =>
                        openAssistant({
                          question:
                            DateTime.fromMillis(e.start, { zone }).year + ' dönemimi benimle yorumlar mısın?',
                          topic: lifePeriodTopic(e.title, range(e), e.source, e.text, r, visible),
                        })
                      }
                    >
                      Asistanla tartış ↗
                    </button>
                  </div>
                </div>
              );
            })}
          </details>
        );
      })}
      {checked.length > 0 && (
        <button className="life-link" onClick={() => save([])}>
          İşaretleri temizle
        </button>
      )}
    </>
  );
}

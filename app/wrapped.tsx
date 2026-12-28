'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Download,
  Info,
  Pause,
  Play,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react';
import { calculateChart, type Profile, type Chart } from '@/lib/astrology';
import { buildWrapped, type WrappedReport } from '@/lib/wrapped';
import { ProfileForm } from './forms';
import { WrappedArt } from './wrapped-art';
import { saveDates, renderCard, shareCard } from './wrapped-export';

const chapters = [
  'Yılın özeti',
  'Yılın teması',
  'Ay ay 2026',
  'Hatırlıyor musun?',
  'Yeni yıl',
  'Takvimine not et',
  'Yılın kartı',
];
const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const last = chapters.length - 1;

function Signs({ report }: { report: WrappedReport }) {
  return (
    <div className="aw-signs">
      {report.sky.map(([label, name]) => (
        <span key={label}>
          <small>{label}</small>
          {name}
        </span>
      ))}
    </div>
  );
}

function Slide({ index, report: r, name }: { index: number; report: WrappedReport; name: string }) {
  const art = <WrappedArt mode={index === last ? 0 : index} seed={r.memory.event.sign} />;
  switch (index) {
    case 0:
      return (
        <>
          <div className="aw-wordmark">
            <b>2026</b>
            <em>Wrapped</em>
          </div>
          {art}
          <div className="aw-intro">
            <h2>{name}, bu senin yılın.</h2>
            <Signs report={r} />
          </div>
        </>
      );
    case 1:
      return (
        <>
          <span className="aw-label">
            2026 · {r.count ? r.count + ' eşleşmeyle öne çıkan' : 'Yılın konusu'}
          </span>
          <h2>{r.planet ?? r.memory.focus}</h2>
          {art}
          <div>
            <h3>{r.headline}</h3>
            <p>{r.story}</p>
          </div>
        </>
      );
    case 2:
      return (
        <>
          <span className="aw-label">2026 · Ay ay gökyüzün</span>
          <div className="aw-stat">
            {r.total}
            <em> / {r.scanned}</em>
          </div>
          <p>
            Bu yıl takip ettiğimiz {r.scanned} gökyüzü olayının {r.total} tanesi doğum haritanla yakından
            eşleşti.
          </p>
          <div
            className="aw-bars"
            role="img"
            aria-label={months.map((m, i) => m + ' ' + r.months[i]).join(', ')}
          >
            {r.months.map((n, i) => (
              <div key={i} className={n === r.peakCount && n ? 'peak' : ''}>
                <b>{n}</b>
                <i style={{ height: (n / Math.max(1, r.peakCount)) * 78 + '%' }} />
                <small>{months[i]}</small>
              </div>
            ))}
          </div>
          {r.peakCount > 0 && (
            <div>
              <h3>{r.peakMonths.length === 1 ? 'En yoğun ay' : 'En yoğun aylar'}</h3>
              <p>
                {r.peakMonths.join(' · ')} {r.peakMonths.length === 1 ? '· ' : '· her birinde '}
                {r.peakCount} eşleşme
              </p>
            </div>
          )}
        </>
      );
    case 3:
      return (
        <>
          <span className="aw-label">2026 · Geriye bir bakış</span>
          <h2>{r.memory.date}</h2>
          <p>{r.memory.event.title}</p>
          {art}
          <div>
            <h3>{r.memory.focus}</h3>
            <p>{r.memory.reflection}</p>
          </div>
        </>
      );
    case 4:
      return (
        <>
          <span className="aw-label">Ve şimdi, sırada…</span>
          <div className="aw-wordmark">
            <b>2027</b>
          </div>
          {art}
          <div>
            <h3>{r.future.title}</h3>
            <p>{r.future.summary}</p>
          </div>
        </>
      );
    case 5:
      return (
        <>
          <span className="aw-label">2027 · Türkiye saatiyle</span>
          <h2>Üç özel tarih</h2>
          <ol className="aw-dates">
            {r.future.dates.map((d) => (
              <li key={d.event.id}>
                <h3>{d.date}</h3>
                <span>{d.event.title}</span>
                <p>{d.tip}</p>
              </li>
            ))}
          </ol>
        </>
      );
    default:
      return (
        <>
          <span className="aw-label">2026 · Yılın kartı</span>
          <h2>{r.headline}</h2>
          {art}
          <h3>
            {r.planet ?? r.memory.focus} · {r.memory.date}
          </h3>
          <Signs report={r} />
          <p className="aw-note">Kartında adın, doğum tarihin, saatin ve yerin görünmez.</p>
        </>
      );
  }
}

function Story({ profile, chart, onClose }: { profile: Profile; chart: Chart; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [info, setInfo] = useState(false);
  const [notice, setNotice] = useState('');
  const card = useRef<File | null>(null);
  const r = useMemo(() => buildWrapped(chart), [chart]);
  const paused = !playing || info || index === last || index === 5;
  const name = Array.from(profile.firstName.trim().split(/\s/)[0]).slice(0, 18).join('');
  function move(next: number) {
    if (next < 0 || next > last) return;
    setNotice('');
    setInfo(false);
    setIndex(next);
  }
  function advance() {
    if (index === 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(true);
    move(index + 1);
  }
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    const pause = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener('visibilitychange', pause);
    return () => {
      dialog.close();
      document.removeEventListener('visibilitychange', pause);
    };
  }, []);
  // Prepare the file before a tap so native sharing keeps its user activation on iOS.
  useEffect(() => {
    if (index !== last || info) return;
    const svg = ref.current?.querySelector('svg.aw-art');
    if (!(svg instanceof SVGSVGElement)) return;
    let live = true;
    renderCard(r, svg)
      .then((file) => {
        if (live) card.current = file;
      })
      .catch(() => {
        if (live) setNotice('Kart hazırlanamadı. Tekrar deneyebilirsin.');
      });
    return () => {
      live = false;
      card.current = null;
    };
  }, [index, info, r]);
  async function share(download: boolean) {
    const svg = ref.current?.querySelector('svg.aw-art');
    if (!(svg instanceof SVGSVGElement)) return;
    try {
      const file = card.current ?? (await renderCard(r, svg));
      const result = await shareCard(file, download);
      if (svg.isConnected) setNotice(result);
    } catch {
      setNotice('Kart hazırlanamadı. Tekrar deneyebilirsin.');
    }
  }
  return (
    <dialog
      className="aw-dialog"
      aria-label="Astral 2026 Wrapped"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (info) setInfo(false);
        else onClose();
      }}
      onKeyDown={(e) => {
        if (!info && e.key === 'ArrowRight') advance();
        if (!info && e.key === 'ArrowLeft') move(index - 1);
      }}
    >
      <section className={'aw-stage aw-s' + index}>
        <div className="aw-progress" aria-hidden="true">
          {chapters.map((c, i) => (
            <span key={c} className={i < index || (i === index && paused) ? 'done' : ''}>
              {i === index && index > 0 && index < 5 && (
                <i
                  key={index}
                  style={{ animationPlayState: paused ? 'paused' : 'running' }}
                  onAnimationEnd={() => move(index + 1)}
                />
              )}
            </span>
          ))}
        </div>
        <header>
          <strong>
            ASTRAL <i>✦</i>
          </strong>
          <span>0{index + 1} / 07</span>
          {index > 0 && index < 5 && !info && (
            <button aria-label={playing ? 'Duraklat' : 'Oynat'} onClick={() => setPlaying(!playing)}>
              {playing ? <Pause /> : <Play />}
            </button>
          )}
          <button
            aria-label={info ? 'Hikâyeye dön' : 'Nasıl hesaplandı?'}
            aria-expanded={info}
            onClick={() => setInfo(!info)}
          >
            <Info />
          </button>
          <button aria-label="Kapat" onClick={onClose}>
            <X />
          </button>
        </header>
        {info ? (
          <div className="aw-method">
            <h2>Haritandan hikâyene</h2>
            <p>
              Yeni ayları, dolunayları, tutulmaları, mevsim geçişlerini ve gezegenlerin geri hareket başlangıç
              ve bitişlerini Türkiye saatine göre taradık.
            </p>
            <p>
              Her olayda doğum haritandaki en yakın ana açıyı en fazla 3° farkla bir kez saydık. En sık
              eşleşen nokta 2026 temana, 2027’de tekrarlanan yaşam alanı ise yeni yıl yorumuna yön verdi.
            </p>
            <p>
              Özel tarihleri seçerken yakın açılara ve tutulmalara ağırlık verdik. 2027 için aralarında en az
              31 gün olan farklı konulara öncelik verdik.
            </p>
            {r.unknown && (
              <p>
                Doğum saatin bilinmediğinden Ay, yükselen ve evleri dışarıda tuttuk. Konuları Güneş burcuna
                göre yorumladık.
              </p>
            )}
            <p>
              Bunlar sembolik astroloji yorumları. Yaşadıklarını kaydetmiyoruz ve geleceği kesin olarak
              bilemeyiz.
            </p>
          </div>
        ) : (
          <div
            className="aw-slide"
            key={index}
            aria-live="polite"
            onPointerDown={(e) => {
              start.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerCancel={() => {
              start.current = null;
            }}
            onPointerUp={(e) => {
              if (!start.current) return;
              const dx = e.clientX - start.current.x,
                dy = e.clientY - start.current.y;
              start.current = null;
              if (Math.abs(dy) > 25 || window.getSelection()?.toString()) return;
              if (dx > 40) move(index - 1);
              else if (dx < -40) advance();
              else if (Math.abs(dx) < 8) {
                if (
                  e.clientX - e.currentTarget.getBoundingClientRect().left <
                    e.currentTarget.clientWidth * 0.3 &&
                  index > 0
                )
                  move(index - 1);
                else advance();
              }
            }}
          >
            <Slide report={r} name={name} index={index} />
          </div>
        )}
        <footer>
          {notice && <div role="status">{notice}</div>}
          {info ? (
            <button className="aw-action" onClick={() => setInfo(false)}>
              Hikâyeye dön <ArrowRight />
            </button>
          ) : (
            <>
              {index > 0 && (
                <button aria-label="Önceki kart" className="aw-circle" onClick={() => move(index - 1)}>
                  <ArrowLeft />
                </button>
              )}
              {index === last ? (
                <>
                  <button className="aw-action" onClick={() => share(false)}>
                    <Share2 /> Paylaş
                  </button>
                  <button className="aw-circle" aria-label="Kartı indir" onClick={() => share(true)}>
                    <Download />
                  </button>
                  <button
                    aria-label="Baştan izle"
                    className="aw-circle"
                    onClick={() => {
                      setPlaying(false);
                      move(0);
                    }}
                  >
                    <RotateCcw />
                  </button>
                </>
              ) : (
                <>
                  {index === 5 && (
                    <button
                      className="aw-action"
                      onClick={() => {
                        saveDates(r);
                        setNotice('Üç tarihi içeren takvim dosyası hazır.');
                      }}
                    >
                      <CalendarPlus /> Takvime ekle
                    </button>
                  )}
                  <button
                    aria-label={index === 0 ? 'Özeti başlat' : 'Sonraki kart'}
                    className={index === 0 ? 'aw-action' : 'aw-circle'}
                    onClick={advance}
                  >
                    {index === 0 ? 'Özeti başlat' : null}
                    <ArrowRight />
                  </button>
                </>
              )}
            </>
          )}
        </footer>
      </section>
    </dialog>
  );
}

export default function Wrapped({ profile, onClose }: { profile: Profile | null; onClose: () => void }) {
  const [guest, setGuest] = useState<Profile | null>(null);
  const person = profile ?? guest;
  const chart = useMemo(() => {
    try {
      return person ? calculateChart(person) : null;
    } catch {
      return null;
    }
  }, [person]);
  if (person) {
    if (!chart) {
      return (
        <p role="alert">
          Doğum bilgilerin eksik. <a href="#profile">Profilini kontrol et ↗</a>
        </p>
      );
    }
    return <Story chart={chart} profile={person} onClose={onClose} />;
  }
  return (
    <section className="aw-form">
      <div className="aw-poster">
        <WrappedArt mode={0} />
        <div className="aw-wordmark">
          <b>2026</b>
          <em>Wrapped</em>
        </div>
      </div>
      <div>
        <h1>Senin gökyüzün.</h1>
        <p>Doğum haritandan 2026’nın öne çıkan anlarını ve 2027’de dikkatini hak eden üç tarihi keşfet.</p>
        <ProfileForm profile={null} readingMode wrappedMode onCalculate={(_, p) => setGuest(p)} />
      </div>
    </section>
  );
}

'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarPlus,
  ChevronUp,
  ChevronDown,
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
import { WrappedChart } from './wrapped-chart';
import { WrappedDetails } from './wrapped-details';
import { SongSlide } from './wrapped-song';
import { WrappedArt } from './wrapped-art';
import { saveDates, renderCard, shareCard } from './wrapped-export';

const chapters = [
  ['cover', 'Yılın özeti'],
  ['theme', 'Yılın teması'],
  ['months', 'Ay ay 2026'],
  ['memory', 'Hatırlıyor musun?'],
  ['song', 'Yılın şarkısı'],
  ['poster', 'Yılın kartı'],
  ['ranking', 'Enlerin'],
  ['outlook', 'Yeni yıl'],
  ['dates', 'Takvimine not et'],
] as const;
export type Chapter = (typeof chapters)[number][0];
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

function Slide({ chapter, report: r, name }: { chapter: Chapter; report: WrappedReport; name: string }) {
  const art = (
    <WrappedArt
      mode={chapter === 'theme' ? 1 : chapter === 'memory' ? 3 : chapter === 'outlook' ? 4 : 0}
      seed={r.memory.event.sign}
    />
  );
  switch (chapter) {
    case 'cover':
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
    case 'theme':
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
    case 'months':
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
    case 'memory':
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
    case 'song':
      return <SongSlide report={r} name={name} />;
    case 'outlook':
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
    case 'dates':
      return (
        <>
          <span className="aw-label">2027 · Türkiye saatiyle</span>
          <h2>Üç özel tarih</h2>
          <ol className="aw-datelist">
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
    case 'ranking':
      return <WrappedChart report={r} />;
    case 'poster':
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
  const [details, setDetails] = useState(false);
  const touch = useRef<{ x: number; y: number; atEdge: boolean } | null>(null);
  const [notice, setNotice] = useState('');
  const card = useRef<File | null>(null);
  const r = useMemo(() => buildWrapped(chart), [chart]);
  const [chapter, chapterTitle] = chapters[index];
  const timed = ['theme', 'months', 'memory', 'song', 'outlook'].includes(chapter);
  const paused = !playing || info || details || !timed;
  const hasExport = ['song', 'poster', 'ranking'].includes(chapter);
  const name = Array.from(profile.firstName.trim().split(/\s/)[0]).slice(0, 18).join('');
  // Safari may cancel the pointer stream when a vertical gesture starts.
  // Capture the starting scroll edge separately, so a scroll through a list never dismisses it.
  function verticalStart(e: React.TouchEvent<HTMLDivElement>) {
    const el = e.currentTarget;
    const atEdge = details ? el.scrollTop <= 1 : el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
    touch.current =
      e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, atEdge } : null;
  }
  function verticalEnd(e: React.TouchEvent<HTMLDivElement>) {
    const from = touch.current;
    touch.current = null;
    if (!from?.atEdge || e.touches.length) return;
    const dy = e.changedTouches[0].clientY - from.y;
    if (Math.abs(dy) < 54 || Math.abs(dy) < Math.abs(e.changedTouches[0].clientX - from.x) * 1.25) return;
    if ((details && dy > 0) || (!details && dy < 0)) {
      start.current = null;
      setDetails(!details);
    }
  }
  const gestures = {
    onTouchStart: verticalStart,
    onTouchEnd: verticalEnd,
    onTouchCancel: () => {
      touch.current = null;
    },
  };
  function move(next: number) {
    if (next < 0 || next > last) return;
    setNotice('');
    setDetails(false);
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
    if (!hasExport || info || details) return;
    const svg = ref.current?.querySelector('svg.aw-art, svg.aw-ranking, svg.aw-record');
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
  }, [index, info, details, r, hasExport]);
  async function share(download: boolean) {
    const svg = ref.current?.querySelector('svg.aw-art, svg.aw-ranking, svg.aw-record');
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
        else if (details) setDetails(false);
        else onClose();
      }}
      onKeyDown={(e) => {
        if (info) return;
        if (details) {
          if (e.key === 'ArrowDown' && e.target === ref.current) setDetails(false);
          return;
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          setDetails(true);
        }
        if (e.key === 'ArrowRight') advance();
        if (!info && e.key === 'ArrowLeft') move(index - 1);
      }}
    >
      <section className={'aw-stage aw-' + chapter + (paused ? ' aw-paused' : '')}>
        <div className="aw-progress" aria-hidden="true">
          {chapters.map(([c], i) => (
            <span key={c} className={i < index || (i === index && paused) ? 'done' : ''}>
              {i === index && timed && (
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
          <span>
            0{index + 1} / 0{chapters.length}
          </span>
          {timed && !info && !details && (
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
        ) : details ? (
          <div className="aw-details" {...gestures} tabIndex={0} role="region" aria-label="Kart detayları">
            <span className="aw-label">{chapterTitle}</span>
            <WrappedDetails report={r} chapter={chapter} />
          </div>
        ) : (
          <div
            {...gestures}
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
              if (e.pointerType === 'mouse' && dy < -54 && Math.abs(dy) > Math.abs(dx) * 1.25) {
                setDetails(true);
                return;
              }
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
            <Slide report={r} name={name} chapter={chapter} />
          </div>
        )}
        {!info && !details && (
          <button className="aw-more" aria-label="Kart detaylarını aç" onClick={() => setDetails(true)}>
            <ChevronUp /> Detayları gör
          </button>
        )}
        <footer>
          {!details && !info && notice && <div role="status">{notice}</div>}
          {info ? (
            <button className="aw-action" onClick={() => setInfo(false)}>
              Hikâyeye dön <ArrowRight />
            </button>
          ) : details ? (
            <button className="aw-action" onClick={() => setDetails(false)}>
              <ChevronDown /> Karta dön
            </button>
          ) : (
            <>
              {index > 0 && (
                <button aria-label="Önceki kart" className="aw-circle" onClick={() => move(index - 1)}>
                  <ArrowLeft />
                </button>
              )}
              {chapter === 'poster' || chapter === 'ranking' ? (
                <>
                  <button aria-label="Paylaş" className="aw-circle" onClick={() => share(false)}>
                    <Share2 />
                  </button>
                  <button className="aw-circle" aria-label="Kartı indir" onClick={() => share(true)}>
                    <Download />
                  </button>
                  {chapter === 'poster' ? (
                    <button aria-label="Enlerini gör" className="aw-action" onClick={advance}>
                      Enlerin <ArrowRight />
                    </button>
                  ) : (
                    <button aria-label="2027’ye geç" className="aw-action" onClick={advance}>
                      2027 <ArrowRight />
                    </button>
                  )}
                </>
              ) : (
                <>
                  {chapter === 'song' && (
                    <>
                      <a
                        className="aw-listen"
                        href={r.song.spotify}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => setPlaying(false)}
                      >
                        Spotify’da ara <ArrowUpRight size={17} />
                      </a>
                      <button
                        className="aw-circle"
                        aria-label="Şarkı kartını indir"
                        onClick={() => share(true)}
                      >
                        <Download />
                      </button>
                    </>
                  )}
                  {chapter === 'dates' && (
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
                  {index === last ? (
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
                  ) : (
                    <button
                      aria-label={index === 0 ? 'Özeti başlat' : 'Sonraki kart'}
                      className={index === 0 ? 'aw-action' : 'aw-circle'}
                      onClick={advance}
                    >
                      {index === 0 ? 'Özeti başlat' : null}
                      <ArrowRight />
                    </button>
                  )}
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
      <div className="aw-guest-poster">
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

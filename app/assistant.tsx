'use client';
import { useEffectEvent, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { ArrowUp, ArrowUpRight, RefreshCw, Square, Trash2, X } from 'lucide-react';
import { DateTime } from 'luxon';
import { api } from '@/lib/api-client';
import { calculateChart, signs, type Profile, type Chart } from '@/lib/astrology';
import { chartSummary, currentSky, prompts, topicPrompts, type AssistantTopic } from '@/lib/assistant';
import type { AssistantLaunchPayload } from '@/lib/assistant-bridge';
import { ageAt } from '@/lib/life-timeline';

type Side = 'left' | 'right';
type Spot = { side: Side; ratio: number };
type Msg = { q: string; a: string };

function parseLaunchDetail(detail: unknown): AssistantLaunchPayload {
  if (typeof detail === 'string') return { question: detail };
  if (detail && typeof detail === 'object') return detail as AssistantLaunchPayload;
  return {};
}

function Star() {
  return (
    <svg width="36" height="36" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <g stroke="currentColor">
        <circle cx="24" cy="24" r="17.5" strokeOpacity=".45" />
        <ellipse cx="24" cy="24" rx="10" ry="22" transform="rotate(46 24 24)" strokeOpacity=".8" />
      </g>
      <path
        fill="currentColor"
        d="M24 6C26 20 28 22 39 24C28 26 26 28 24 42C22 28 20 26 9 24C20 22 22 20 24 6Z"
      />
      <circle cx="38" cy="10" r="2" fill="currentColor" />
    </svg>
  );
}

function Launcher({ show }: { show: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    left: number;
    top: number;
    moving: boolean;
    limits: ReturnType<typeof bounds>;
    nextLeft: number;
    nextTop: number;
    frame: number | null;
  } | null>(null);
  const moved = useRef(false);
  const spot = useRef<Spot>({ side: 'right', ratio: 1 });
  function bounds() {
    const el = button.current!;
    const css = getComputedStyle(el);
    const pad = parseFloat(css.getPropertyValue('scroll-margin-left')) || 0;
    const nav = document.querySelector('.bottom-nav')?.getBoundingClientRect();
    const top =
      Math.max(12, document.querySelector('.site-header')?.getBoundingClientRect().bottom || 0) + 10;
    const bottom = (nav?.height ? nav.top : window.innerHeight) - el.offsetHeight - 16;
    return {
      left: 12 + pad,
      right: document.documentElement.clientWidth - el.offsetWidth - 12 - pad,
      top: Math.min(top, bottom),
      bottom,
    };
  }
  function place(save = false) {
    if (drag.current) return;
    const el = button.current;
    if (!el) return;
    const { side, ratio } = spot.current;
    const b = bounds();
    el.style.transform = translate(b[side], b.top + (b.bottom - b.top) * ratio);
    el.dataset.placed = 'true';
    if (save)
      try {
        localStorage.setItem('astral.orbit', JSON.stringify(spot.current));
      } catch {}
  }
  function translate(x: number, y: number) {
    return 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)';
  }
  const replaceSpot = useEffectEvent(() => place());
  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem('astral.orbit') || 'null');
      if (p && ['left', 'right'].includes(p.side) && Number.isFinite(p.ratio) && p.ratio >= 0 && p.ratio <= 1)
        spot.current = p;
    } catch {}
    const update = () => replaceSpot();
    update();
    window.addEventListener('resize', update);
    window.addEventListener('pageshow', update);
    return () => {
      const frame = drag.current?.frame;
      if (frame != null) cancelAnimationFrame(frame);
      window.removeEventListener('resize', update);
      window.removeEventListener('pageshow', update);
    };
  }, []);
  function start(e: PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0 || !e.isPrimary) return;
    const el = e.currentTarget;
    const { left, top } = el.getBoundingClientRect();
    moved.current = false;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, left, top, moving: false, limits: bounds(), nextLeft:left, nextTop:top, frame:null };
    el.setPointerCapture(e.pointerId);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const p = drag.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x,
      dy = e.clientY - p.y;
    if (!p.moving && Math.hypot(dx, dy) < 6) return;
    const el = e.currentTarget;
    if (!p.moving) {
      moved.current = p.moving = true;
      el.dataset.moving = 'true';
    }
    p.nextLeft = Math.max(p.limits.left, Math.min(p.limits.right, p.left + dx));
    p.nextTop = Math.max(p.limits.top, Math.min(p.limits.bottom, p.top + dy));
    if (p.frame === null) p.frame = requestAnimationFrame(() => {
      p.frame = null;
      el.style.transform = translate(p.nextLeft, p.nextTop);
    });
  }
  function stop(e: PointerEvent<HTMLButtonElement>) {
    const p = drag.current;
    if (!p || p.id !== e.pointerId) return;
    drag.current = null;
    if (!p.moving) return;
    if (p.frame !== null) cancelAnimationFrame(p.frame);
    const b = p.limits;
    delete e.currentTarget.dataset.moving;
    spot.current = {
      side: p.nextLeft < (b.right + b.left) / 2 ? 'left' : 'right',
      ratio: Math.max(0, Math.min(1, (p.nextTop - b.top) / Math.max(1, b.bottom - b.top))),
    };
    place(true);
  }
  return (
    <button
      className="orbit-launch"
      ref={button}
      type="button"
      title="Astral’a sor · Taşımak için sürükle"
      aria-label="Astroloji asistanını aç"
      aria-haspopup="dialog"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onKeyDown={(e) => {
        if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
          spot.current.side = e.key === 'ArrowLeft' ? 'left' : 'right';
        else
          spot.current.ratio = Math.min(
            1,
            Math.max(0, spot.current.ratio + (e.key === 'ArrowUp' ? -0.15 : 0.15)),
          );
        place(true);
      }}
      onClick={(e) => {
        if (!moved.current || e.detail === 0) show();
        moved.current = false;
      }}
    >
      <Star />
    </button>
  );
}

export function Assistant({ profile, signedIn }: { profile: Profile | null; signedIn: boolean }) {
  const [open, setOpen] = useState<boolean | null>(null);
  const [intro, setIntro] = useState('');
  const [topic, setTopic] = useState<AssistantTopic | null>(null);
  const [personal, setPersonal] = useState(true);

  const show = () => setOpen(true);
  useEffect(() => {
    function launch(event: Event) {
      const payload = parseLaunchDetail((event as CustomEvent<unknown>).detail);
      setIntro(payload.question || '');
      if ('topic' in payload) setTopic(payload.topic ?? null);
      setOpen(true);
    }
    window.addEventListener('astral:ask', launch);
    return () => window.removeEventListener('astral:ask', launch);
  }, []);
  const mounted = open !== null;
  const chart = useMemo(() => (mounted && profile ? calculateChart(profile) : null), [profile, mounted]);

  return (
    <>
      <Launcher show={show} />
      {open !== null && (
        <Chat
          key={JSON.stringify([chart?.utc, chart?.ascendant, chart?.unknownTime, !!chart && personal])}
          open={open}
          close={() => {
            setOpen(false);
            setIntro('');
          }}
          initial={intro}
          signedIn={signedIn}
          chart={personal ? chart : null}
          canUseChart={!!chart}
          toggle={() => setPersonal((v) => !v)}
          profile={profile}
          topic={topic}
          clearTopic={() => setTopic(null)}
        />
      )}
    </>
  );
}

type ChatProps = {
  open: boolean;
  close: () => void;
  initial: string;
  signedIn: boolean;
  chart: Chart | null;
  canUseChart: boolean;
  toggle: () => void;
  profile: Profile | null;
  topic: AssistantTopic | null;
  clearTopic: () => void;
};

function Chat({
  open,
  close,
  initial,
  signedIn,
  chart,
  canUseChart,
  toggle,
  profile,
  topic,
  clearTopic,
}: ChatProps) {
  const [adult, confirm] = useState(false);
  const panel = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const request = useRef<AbortController | null>(null);
  const [draft, setDraft] = useState(initial);
  const [history, setHistory] = useState<Msg[]>([]);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const [page, setPage] = useState(0);
  const [now, setNow] = useState(() => new Date());
  const eligible = !profile || ageAt(profile, now.getTime()) >= 18;
  const [confirming, setConfirming] = useState(false);
  const sky = useMemo(() => currentSky(now), [now]);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => {
    if (!open) return;
    const el = panel.current!;
    el.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const viewport = window.visualViewport;
    const resize = () => {
      el.style.setProperty('--visible', (viewport?.height || window.innerHeight) + 'px');
      el.style.setProperty('--offset', (viewport?.offsetTop || 0) + 'px');
    };
    const refresh = () => setNow(new Date());
    resize();
    refresh();
    const timer = setInterval(refresh, 60000);
    viewport?.addEventListener('resize', resize);
    viewport?.addEventListener('scroll', resize);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      viewport?.removeEventListener('resize', resize);
      viewport?.removeEventListener('scroll', resize);
      el.close();
      document.body.style.overflow = old;
    };
  }, [open]);
  useEffect(() => {
    function changeDraft(e: Event) {
      const payload = parseLaunchDetail((e as CustomEvent<unknown>).detail);
      if (typeof payload.question === 'string' && payload.question) setDraft(payload.question);
      setPage(0);
      setError('');
      requestAnimationFrame(() => field.current?.focus());
    }
    window.addEventListener('astral:ask', changeDraft);
    return () => window.removeEventListener('astral:ask', changeDraft);
  }, []);
  useEffect(() => {
    if (open && log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [open, history, pending, error, confirming]);
  function cancel() {
    request.current?.abort();
    request.current = null;
    setDraft(pending);
    setPending('');
  }
  function reset() {
    request.current?.abort();
    request.current = null;
    setHistory([]);
    setError('');
    setDraft('');
    setPending('');
    setConfirming(false);
  }
  async function send(approved = false) {
    const q = draft.trim();
    if (!eligible || !q || request.current) return;
    if (!adult && !approved) {
      setConfirming(true);
      field.current?.blur();
      return;
    }
    if (approved) confirm(true);
    setConfirming(false);
    const controller = new AbortController();
    request.current = controller;
    setPending(q);
    setError('');
    setDraft('');
    field.current?.blur();
    try {
      const result = await api<{ answer: string }>(
        'assistant',
        'POST',
        {
          question: q,
          adult: true,
          history: history.slice(-6).map(({ q, a }) => ({ q, a: a.slice(0, 2200) })),
          chart: chart ? chartSummary(chart, currentSky(new Date())) : null,
          topic: !chart && topic?.kind==='event'
            ? {...topic,summary:topic.summary.split('\nKişisel bölüm')[0]}
            : topic ?? null,
        },
        controller.signal,
      );
      if (!controller.signal.aborted) setHistory((prev) => [...prev, { q, a: result.answer }]);
    } catch (e) {
      if (!controller.signal.aborted) {
        setError(e instanceof Error ? e.message : 'Yanıt alınamadı.');
        setDraft(q);
      }
    } finally {
      if (request.current === controller) {
        request.current = null;
        setPending('');
      }
    }
  }
  const date = DateTime.fromJSDate(now, { zone: 'Europe/Istanbul' }).setLocale('tr').toFormat('d MMMM');
  const empty = !history.length && !pending;
  const activePrompts =
    topic && page % 3 === 0 ? topicPrompts(topic) : prompts(sky, chart, topic ? page - 1 : page);
  return (
    <dialog
      ref={panel}
      className="orbit-panel"
      aria-labelledby="orbit-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="orbit-inner">
        <header>
          <Star />
          <div>
            <h2 id="orbit-title">Astral’a sor</h2>
            <small>
              {chart ? 'Kişisel harita' : 'Genel yorum'} · {date}
            </small>
          </div>
          {!empty && (
            <button className="orbit-icon" onClick={reset} aria-label="Sohbeti temizle">
              <Trash2 size={17} />
            </button>
          )}
          <button className="orbit-icon" onClick={close} aria-label="Asistanı kapat">
            <X size={22} />
          </button>
        </header>
        {topic && (
          <div className="orbit-context" role="note">
            <span>
              <strong>Bağlam:</strong> {topic.title}
            </span>
            <button type="button" onClick={clearTopic} aria-label="Bağlamı kaldır">
              <X size={15} />
            </button>
          </div>
        )}
        <div className="orbit-log" ref={log} role="log" aria-live="polite">
          {empty && (
            <div className="orbit-start">
              <div className="orbit-moon">
                {sky.moon.name} · Ay {signs[sky.moon.sign].name} burcunda
              </div>
              <h3>{topic ? 'Bu konuyu birlikte açalım.' : 'Bugün aklında ne var?'}</h3>
              {eligible && (
                <>
                  <div className="orbit-suggestions">
                    {activePrompts.map((q) => (
                      <button
                        key={q}
                        onClick={() => {
                          setDraft(q);
                          setError('');
                          field.current?.focus();
                        }}
                      >
                        {q}
                        <ArrowUpRight size={17} />
                      </button>
                    ))}
                  </div>
                  <button className="orbit-link" onClick={() => setPage((p) => p + 1)}>
                    <RefreshCw size={13} />
                    Başka sorular
                  </button>
                  {canUseChart ? (
                    <label className="orbit-mode">
                      <input type="checkbox" checked={!!chart} onChange={toggle} />
                      Doğum haritamı kullan
                    </label>
                  ) : (
                    <a href="#reading" onClick={close} className="orbit-link">
                      Haritamı oluştur <ArrowUpRight size={15} />
                    </a>
                  )}
                  {chart?.unknownTime && (
                    <p>Doğum saatin eksik. Ay burcun ve yükselenin yoruma katılmıyor.</p>
                  )}
                </>
              )}
            </div>
          )}
          {history.map(({ q, a }, i) => (
            <div key={i} className="orbit-turn">
              <p className="orbit-user">{q}</p>
              <b>ASTRAL</b>
              <p>{a}</p>
            </div>
          ))}
          {pending && (
            <div className="orbit-turn">
              <p className="orbit-user">{pending}</p>
              <b>ASTRAL</b>
              <p role="status">{chart ? 'Haritana bakıyorum…' : 'Gökyüzüne bakıyorum…'}</p>
            </div>
          )}
          {error && (
            <p className="orbit-error" role="alert">
              {error}
            </p>
          )}
          {!eligible && <p>Astroloji asistanı 18 yaş ve üzeri kullanıcılar içindir.</p>}
        </div>
        {eligible && (
          <div className="orbit-end">
            {confirming ? (
              <div className="orbit-confirm">
                <p>
                  Sorun, son altı mesajlaşman
                  {chart ? ', haritandaki burç, derece, ev ve açı bilgileri' : ''}
                  {topic ? ' ve seçtiğin bölüm özeti' : ''} Google Gemini’ye iletilir. Kişisel veya hassas
                  bilgi yazma.
                </p>
                <button onClick={() => void send(true)}>18 yaşımı doldurdum, gönder</button>
                <button className="orbit-link" onClick={() => setConfirming(false)}>
                  Vazgeç
                </button>
              </div>
            ) : (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void send();
                  }}
                >
                  <textarea
                    ref={field}
                    rows={2}
                    maxLength={800}
                    disabled={!!pending}
                    placeholder={topic ? 'Bu konu hakkında bir soru yaz…' : 'Bir soru yaz…'}
                    aria-label="Astroloji sorusu"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                        e.preventDefault();
                        void send();
                      }
                    }}
                  />
                  {pending ? (
                    <button type="button" aria-label="Yanıtı durdur" onClick={cancel}>
                      <Square size={14} fill="currentColor" />
                    </button>
                  ) : (
                    <button type="submit" aria-label="Soruyu gönder" disabled={!draft.trim()}>
                      <ArrowUp size={21} />
                    </button>
                  )}
                </form>
                <small>
                  Gemini · Sembolik yorum · {signedIn ? 'Günde 25 soru' : 'Misafir olarak günde 5 soru'}
                </small>
              </>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}

'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/api-client';
import { answerReading, letter } from '@/lib/life-guide';
import { range, topics, type Reading } from '@/lib/life-timeline';
import { signs } from '@/lib/astrology';
import { lifeSummaryTopic, openAssistant } from '@/lib/assistant-bridge';
import { toast } from 'sonner';

type Frequency = 'week' | 'month' | 'off';
type Settings = { chat: boolean; mail: boolean; frequency: Frequency };
function useServices() {
  const [config, setConfig] = useState<Settings | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    api<Settings>('reading', 'GET', undefined, controller.signal)
      .then(setConfig)
      .catch(() => {
        if (!controller.signal.aborted) setConfig({ chat: false, mail: false, frequency: 'off' });
      });
    return () => controller.abort();
  }, []);
  return { config, setConfig };
}
export function Letters({
  r,
  signedIn,
  saved,
  adult,
  onAuth,
}: {
  r: Reading;
  signedIn: boolean;
  saved: boolean;
  adult: boolean;
  onAuth: () => void;
}) {
  const { config, setConfig } = useServices();
  const [frequency, choose] = useState<'week' | 'month'>('month');
  const [busy, setBusy] = useState(false);
  const lines = useMemo(() => letter(r.chart, r.now, frequency), [r, frequency]);
  async function update(next: Frequency) {
    if (!config) return;
    setBusy(true);
    try {
      const result = await api<{ frequency: Frequency }>('reading', 'POST', { frequency: next });
      setConfig({ ...config, ...result });
      toast.success(next === 'off' ? 'Abonelik durduruldu.' : 'Mektup tercihin kaydedildi.');
    } catch {
      toast.error('Tercihin kaydedilemedi. Yeniden dene.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="life-options">
        <button aria-pressed={frequency === 'week'} onClick={() => choose('week')}>
          Gelecek hafta
        </button>
        <button aria-pressed={frequency === 'month'} onClick={() => choose('month')}>
          Gelecek ay
        </button>
      </div>
      <div className="life-highlight">
        <span className="mono-label">GÖKYÜZÜ MEKTUBUN</span>
        <h3>{lines[0]}</h3>
        {lines.slice(1).map((s) => (
          <p key={s}>{s}</p>
        ))}
      </div>
      <p className="life-muted">
        Günler Türkiye saatine göre hesaplanır. Ay’ın öğle saatindeki konumuyla doğum Güneşin arasındaki açı,
        günün temposuna dair sembolik bir ipucu verir.
      </p>
      {config?.mail &&
        adult &&
        (!signedIn ? (
          <button className="life-link" onClick={onAuth}>
            E-postayla almak için giriş yap ↗
          </button>
        ) : (
          <>
            {saved ? (
              <>
                <p>Doğrulanmış e-posta adresine seçtiğin dönem başlamadan bir gün önce gönderilir.</p>
                <button
                  className="deep-button"
                  disabled={busy || frequency === config.frequency}
                  onClick={() => update(frequency)}
                >
                  {frequency === 'month' ? 'Aylık' : 'Haftalık'}{' '}
                  {frequency === config.frequency ? 'aboneliğin etkin' : 'mektuba abone ol'}
                </button>
              </>
            ) : (
              <p>Abonelik için hesabına kayıtlı doğum profilini aç.</p>
            )}
            {config.frequency !== 'off' && (
              <button disabled={busy} className="life-link" onClick={() => update('off')}>
                E-postaları durdur
              </button>
            )}
          </>
        ))}
      {config && !config.mail && (
        <p className="life-muted">Mektubun burada otomatik yenilenir. E-posta gönderimi henüz etkin değil.</p>
      )}
    </>
  );
}
export function Ask({
  r,
  visible,
  initial,
  signedIn,
}: {
  r: Reading;
  visible: number[];
  initial: string;
  signedIn: boolean;
}) {
  const { config } = useServices();
  const [text, setText] = useState(initial);
  const [external, setExternal] = useState(false);
  const [messages, setMessages] = useState<{ q: string; a: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  async function send(value: string) {
    const q = value.trim();
    if (!q || busy) return;
    setText('');
    let a = answerReading(r, q, visible);
    if (external && config?.chat) {
      setBusy(true);
      const controller = new AbortController();
      pending.current = controller;
      try {
        const context = JSON.stringify({
          local: a,
          signs: r.chart.positions
            .filter((x) => x.name !== 'Ay' || !r.chart.unknownTime)
            .map((x) => [x.name, signs[x.sign].name, x.house]),
          periods: r.windows
            .filter((w) => w.end >= r.now && visible.includes(w.topic))
            .slice(0, 14)
            .map((w) => [range(w), topics[w.topic][0], w.source]),
          history: messages.slice(-2),
        }).slice(0, 5500);
        a = (await api<{ answer: string }>('reading', 'POST', { question: q, context }, controller.signal))
          .answer;
      } catch {
        if (controller.signal.aborted) return;
        toast.error('Dış servise ulaşılamadı. Rehberindeki yerel yanıt gösteriliyor.');
      } finally {
        setBusy(false);
      }
    }
    setMessages((prev) => [...prev, { q, a }]);
  }
  return (
    <>
      <p>
        Bir yıl veya merak ettiğin konuyu yaz. Yanıtlar rehberindeki dönemlerden ve doğum haritandan gelir.
      </p>
      <button
        className="orbit-discuss"
        type="button"
        onClick={() =>
          openAssistant({
            question: text.trim() || undefined,
            topic: lifeSummaryTopic(r, visible),
          })
        }
      >
        Rehberini kişisel astrologla tartış ↗
      </button>
      {signedIn && config?.chat && (
        <label className="life-check">
          <input type="checkbox" checked={external} onChange={(e) => setExternal(e.target.checked)} />
          Sorumu, son iki yanıtı ve harita özetimi yapay zekâ hizmetiyle paylaşarak yorum al.
        </label>
      )}
      <div className="life-options">
        {[
          'İş değiştirmek için hangi dönem?',
          'Aşk hayatım nasıl görünüyor?',
          'Satürn dönüşüm ne zaman?',
          'Neden fazla düşünüyorum?',
        ].map((q) => (
          <button key={q} disabled={busy} onClick={() => send(q)}>
            {q}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {messages.map(({ q, a }, i) => (
          <div className="life-row" key={i}>
            <h4>{q}</h4>
            <p>{a}</p>
            <button
              type="button"
              className="orbit-discuss"
              onClick={() =>
                openAssistant({
                  question: q,
                  topic: lifeSummaryTopic(r, visible, {
                    title: 'Yaşam Rehberi · Soru',
                    focus: q,
                    localAnswer: a,
                  }),
                })
              }
            >
              Bunu asistanla tartış ↗
            </button>
          </div>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(text);
        }}
      >
        <input
          aria-label="Sorun"
          placeholder="Bir yıl veya konu yaz…"
          maxLength={400}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button className="deep-button" disabled={busy || !text.trim()}>
          {busy ? 'Yanıt hazırlanıyor…' : 'Sor ↗'}
        </button>
      </form>
      <div className="orbit-discuss-row">
        <button
          type="button"
          className="orbit-discuss"
          onClick={() =>
            openAssistant({
              question: text.trim() || undefined,
              topic: lifeSummaryTopic(r, visible, {
                localAnswer: text.trim() ? answerReading(r, text.trim(), visible) : undefined,
              }),
            })
          }
        >
          Asistana sor ↗
        </button>
        {busy ? (
          <button className="life-link" onClick={() => pending.current?.abort()}>
            Durdur
          </button>
        ) : (
          messages.length > 0 && (
            <button className="life-link" onClick={() => setMessages([])}>
              Sohbeti temizle
            </button>
          )
        )}
      </div>
    </>
  );
}

import type { AssistantTopic } from './assistant';
import { degreeLabel, signs, zodiac, type Chart, type Period, type Sky, type signReading } from './astrology';
import type { AstroLine } from './astrocartography';
import type { dailyGuide } from './daily-guide';
import type { areaGuide } from './life-guide';
import type { systems } from './life-systems';
import { lords, range, themes, topics, type Reading } from './life-timeline';
import type { Compatibility } from './synastry';
import type { Draw } from './tarot';
import type { readableTarot } from './tarot-reading';
import { personalFocus, personalTransits } from './transits';

export type AssistantLaunchPayload = {
  question?: string;
  topic?: AssistantTopic | null;
};

const MAX_SUMMARY = 2400;
const periodLabels: Record<Period, string> = {
  daily: 'Günlük',
  weekly: 'Haftalık',
  monthly: 'Aylık',
};

function clip(text: string, max = MAX_SUMMARY) {
  const clean = text.replace(/\n{3,}/g, '\n\n').trim();
  return clean.length <= max ? clean : clean.slice(0, max - 1).trimEnd() + '…';
}

function makeTopic(kind: AssistantTopic['kind'], title: string, lines: string[]): AssistantTopic {
  return {
    kind,
    title: clip(title, 120),
    summary: clip(lines.filter(Boolean).join('\n')),
  };
}

export function openAssistant(payload: AssistantLaunchPayload) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<AssistantLaunchPayload>('astral:ask', { detail: payload }));
}

export function lifeSummaryTopic(
  r: Reading,
  visible: number[],
  options?: { title?: string; focus?: string; localAnswer?: string },
): AssistantTopic {
  const lines: string[] = [];
  if (options?.focus) lines.push(`Odak soru: ${options.focus}`);
  if (options?.localAnswer) lines.push(`Rehberdeki yanıt: ${clip(options.localAnswer, 700)}`);
  if (r.current) {
    lines.push(
      `Güncel Vimşottari dönemi: ${range(r.current)} · ${lords[r.current.major]} / ${lords[r.current.minor]} — ${themes[r.current.minor][0]}.`,
    );
  }
  if (r.chart.unknownTime) {
    lines.push('Not: Doğum saati bilinmiyor; yükselen, evler ve Ay kaynaklı dönemler hariç tutuldu.');
  }
  const upcoming = r.windows
    .filter((w) => w.end >= r.now && visible.includes(w.topic))
    .slice(0, 6)
    .map((w) => `- ${range(w)} · ${topics[w.topic][0]} (${w.kind}, ${w.source}): ${clip(w.text, 160)}`);
  if (upcoming.length) {
    lines.push('Öne çıkan güncel/yaklaşan dönemler:', ...upcoming);
  }
  return makeTopic('life', options?.title || 'Yaşam Rehberi', lines);
}

export function lifePeriodTopic(
  label: string,
  periodRange: string,
  source: string,
  text: string,
  r: Reading,
  visible: number[],
): AssistantTopic {
  const lines: string[] = [
    `Dönem: ${label} (${periodRange})`,
    `Astrolojik kaynak: ${source}`,
    `Rehber özeti: ${clip(text, 650)}`,
  ];
  if (r.current) {
    lines.push(
      `Güncel Vimşottari dönemi: ${range(r.current)} · ${lords[r.current.major]} / ${lords[r.current.minor]}`,
    );
  }
  const related = r.windows
    .filter((w) => w.end >= r.now && visible.includes(w.topic))
    .slice(0, 3)
    .map((w) => `- ${range(w)} · ${topics[w.topic][0]} (${w.source})`);
  if (related.length) lines.push('Yaklaşan diğer dönemler:', ...related);
  return makeTopic('life', `Yaşam Rehberi · ${label}`, lines);
}

export function lifeAreaTopic(areaName: string, guide: ReturnType<typeof areaGuide>): AssistantTopic {
  const lines: string[] = [
    `Yaşam alanı: ${areaName}`,
    `Temel gösterge: ${guide.planet}`,
    `Eğilim: ${guide.intro}`,
  ];
  if (guide.past) lines.push(`Geçmiş (${range(guide.past)}): ${clip(guide.past.text, 280)}`);
  if (guide.current) lines.push(`Şu an (${range(guide.current)}): ${clip(guide.current.text, 320)}`);
  if (guide.next) lines.push(`Sırada (${range(guide.next)}): ${clip(guide.next.text, 320)}`);
  return makeTopic('life', `Yaşam alanı · ${areaName}`, lines);
}

export function lifeSystemsTopic(data: ReturnType<typeof systems>): AssistantTopic {
  const lines: string[] = [
    'Yedi sistem karşılaştırması:',
    ...data.list.map((x) => `- ${x.name}: ${x.title} (${clip(x.detail, 120)})`),
  ];
  const shared = data.groups.filter((g) => g.members.length > 1);
  if (shared.length) {
    lines.push('Ortak temalar: ' + shared.map((g) => `${g.name} (${g.members.join(', ')})`).join('; '));
  }
  lines.push(
    'Önümüzdeki 6 yıl:',
    ...data.years.map((y) => `- ${y.year} (${y.age} yaş): ${y.title}`),
  );
  return makeTopic('life', 'Yedi sistem ve 6 yıl', lines);
}

export function tarotTopic(
  draws: Draw[],
  topic: string,
  reading: ReturnType<typeof readableTarot>,
  intention?: string,
): AssistantTopic {
  const topicName = topic === 'love' ? 'İlişkiler' : topic === 'career' ? 'İş ve hedefler' : 'Genel';
  const lines: string[] = [
    `Açılım: ${draws.length === 1 ? 'Tek kart' : 'Üç kart'} · Konu: ${topicName}`,
    ...(intention?.trim() ? [`Niyet: ${clip(intention.trim(), 240)}`] : []),
    `Başlık: ${reading.title}`,
    `Özet: ${clip(reading.summary, 350)}`,
    'Kartlar:',
    ...reading.cards.map(
      (c) =>
        `- ${c.position}: ${c.name} (${c.reversed ? 'Ters' : 'Düz'}) — ${clip(c.meaning, 220)}${c.context ? ` [${clip(c.context, 120)}]` : ''}`,
    ),
    ...(reading.connections.length
      ? ['Kartların bağlantısı: ' + clip(reading.connections.join(' '), 300)]
      : []),
    `Öneri adımı: ${reading.action}`,
  ];
  return makeTopic('tarot', `Tarot · ${draws.length === 1 ? 'Tek kart' : 'Üç kart'}`, lines);
}

export function compatibilityTopic(comparison: Compatibility): AssistantTopic {
  const scoreText = comparison.energyRange
    ? `~%${comparison.energyRange.min}–${comparison.energyRange.max} (olası saat aralığı)`
    : comparison.energy !== null
      ? `%${comparison.energy}`
      : 'Sayısal puan hesaplanmadı';
  const placements = comparison.placements
    .filter((p) => p.yours || p.theirs)
    .map((p) => `- ${p.label}: Sen ${p.yours || 'bilinmiyor'} / Karşı taraf ${p.theirs || 'bilinmiyor'} (${p.relation})`);
  const themeLines = comparison.themes
    .filter((t) => t.basis !== 'unavailable')
    .slice(0, 6)
    .map((t) => {
      const s = t.scoreRange
        ? `~%${t.scoreRange.min}–${t.scoreRange.max}`
        : t.score !== null
          ? `%${t.score}`
          : 'burç temelli';
      return `- ${t.label} (${s}): ${clip(t.summary, 160)}`;
    });
  const topAspects = comparison.aspects
    .slice(0, 6)
    .map((a) => `- Senin ${a.yours} ${a.name} karşı tarafın ${a.theirs} (${a.orb.toFixed(1)}° orb)`);
  const lines: string[] = [
    `Enerji uyumu: ${scoreText}`,
    `Kapsam: ${comparison.coverage} başlık${comparison.basis ? ` (${comparison.basis})` : ''}`,
    `Genel özet: ${clip(comparison.summary, 300)}`,
    ...(placements.length ? ['Yerleşimler:', ...placements] : []),
    ...(themeLines.length ? ['Başlıklar:', ...themeLines] : []),
    ...(topAspects.length ? ['Başlıca sinastri açıları:', ...topAspects] : []),
  ];
  return makeTopic('compatibility', 'Uyum analizi', lines);
}

export function homeSummaryTopic(
  period: Period,
  sky: Sky,
  guide: ReturnType<typeof dailyGuide>,
): AssistantTopic {
  const lines: string[] = [
    `${periodLabels[period]} özet · ${sky.start.slice(0, 10)}`,
    `Başlık: ${guide.title}`,
    `Özet: ${clip(guide.body, 360)}`,
    ...(guide.personal ? [`Kişisel bakış: ${clip(guide.personal, 300)}`] : []),
    `Ay: ${guide.moonSign} · Evre: ${sky.moon.name}`,
    ...(guide.scores?.length
      ? [
          'Sembolik puanlar: ' + guide.scores.map((s) => `${s.label} %${s.value}`).join(', '),
        ]
      : []),
    ...(guide.evidence.length
      ? [
          'Dayanak transitler:',
          ...guide.evidence
            .slice(0, 4)
            .map((e) => `- ${e.transit} ${e.aspect} doğum ${e.natal} (${e.orb.toFixed(1)}° orb, ${e.days} gün)`),
        ]
      : []),
  ];
  return makeTopic('home', `${periodLabels[period]} özet`, lines);
}

export function signDetailTopic(
  signIndex: number,
  period: Period,
  sky: Sky,
  reading: ReturnType<typeof signReading>,
): AssistantTopic {
  const signName = signs[signIndex].name;
  const lines: string[] = [
    `${signName} · ${periodLabels[period]} genel yorum (${sky.start.slice(0, 10)})`,
    `Başlık: ${reading.title}`,
    `Özet: ${clip(reading.summary, 350)}`,
    `İlişkiler: ${clip(reading.love, 280)}`,
    `İş ve hedefler: ${clip(reading.work, 280)}`,
    `Değerlendirme: ${clip(reading.reflection, 280)}`,
    `Kendine sor: ${reading.question}`,
  ];
  return makeTopic('sign', `${signName} · ${periodLabels[period]}`, lines);
}

export function transitsTopic(chart: Chart, sky: Sky): AssistantTopic {
  const transits = personalTransits(chart, sky).filter((t) => !chart.unknownTime || t.natal !== 'Ay');
  const lines: string[] = [
    `Tarih: ${sky.sampleDate.slice(0, 10)} (İstanbul 12:00)`,
    `Genel odak: ${clip(personalFocus(chart, sky), 300)}`,
    ...(transits.length
      ? [
          'En yakın transitler:',
          ...transits.map((t) => `- ${t.transit} ${t.aspect} doğum ${t.natal} (${t.orb.toFixed(2)}° orb)`),
        ]
      : ['3° orb içinde belirgin kişisel transit görünmüyor.']),
  ];
  return makeTopic('transits', 'Bugünkü transitler', lines);
}

export function natalChartTopic(chart: Chart): AssistantTopic {
  const core = chart.positions
    .filter((p) => !chart.unknownTime || p.name !== 'Ay')
    .slice(0, 7)
    .map(
      (p) =>
        `- ${p.name}: ${degreeLabel(p.longitude)}${p.house ? ` (${p.house}. ev)` : ''}${p.retrograde ? ' · R' : ''}`,
    );
  const aspects = chart.aspects
    .slice(0, 6)
    .map((a) => `- ${a.a} ${a.name} ${a.b} (${a.orb.toFixed(2)}° orb)`);
  const lines: string[] = [
    chart.unknownTime
      ? 'Doğum saati bilinmiyor; Ay, yükselen ve evler hariç.'
      : `Yükselen: ${chart.ascendant !== null ? degreeLabel(chart.ascendant) : '—'} · MC: ${chart.midheaven !== null ? degreeLabel(chart.midheaven) : '—'}`,
    'Temel yerleşimler:',
    ...core,
    ...(aspects.length ? ['Öne çıkan doğum açıları:', ...aspects] : []),
  ];
  return makeTopic('chart', 'Doğum haritası özeti', lines);
}

export function astroCityTopic(
  cityName: string,
  countryName: string,
  details: { line: AstroLine; distance: number }[],
  radius: number,
  relocated: { ascendant: number; midheaven: number },
): AssistantTopic {
  const lines: string[] = [
    `İncelenen şehir: ${cityName}, ${countryName}`,
    `Relokasyon yükselen: ${signs[zodiac(relocated.ascendant).sign].name} (${degreeLabel(relocated.ascendant)})`,
    `Relokasyon MC: ${signs[zodiac(relocated.midheaven).sign].name} (${degreeLabel(relocated.midheaven)})`,
    `Yakınlık bandı: ${radius} km`,
    ...(details.length
      ? [
          'En yakın gezegen hatları:',
          ...details
            .slice(0, 3)
            .map(
              (d) =>
                `- ${d.line.planet}–${d.line.angle}: ${Math.round(d.distance)} km (${d.distance <= radius ? 'bant içinde' : 'bant dışında'})`,
            ),
        ]
      : ['Seçili filtrelerde yakın hat bulunmuyor.']),
  ];
  return makeTopic('astrocartography', `Astrokartografi · ${cityName}`, lines);
}

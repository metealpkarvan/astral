import { friendUpdatesFromPoints } from './friend-updates';
import { chartPoints, type ChartPoint, type Compatibility, type ScoreRange } from './synastry';
import type { SharedChart } from './social';
import type { Sky } from './astrology';

export type WindowSample = {
  points: ChartPoint[];
  scores: (number | null)[];
  energy: number | null;
  minute: number;
};
export type DailyWindow = NonNullable<ReturnType<typeof dailyWindow>>;

export function scoreRange(values: (number | null)[]): ScoreRange | null {
  const valid = values.filter((v): v is number => v !== null);
  return valid.length ? {
    min: Math.min(...valid), max: Math.max(...valid),
    scoredSamples: valid.length, totalSamples: values.length,
  } : null;
}

// Split at gaps and daylight-saving jumps. Do not invent minutes between disjoint matches.
function localTimes(samples: WindowSample[]) {
  const clock = (m: number) => [Math.floor(m / 60), m % 60].map(n => String(n).padStart(2, '0')).join(':');
  const blocks: { start: number; end: number }[] = [];
  for (const { minute } of samples) {
    const last = blocks.at(-1);
    if (last && minute === last.end + 5) last.end = minute;
    else blocks.push({ start: minute, end: minute });
  }
  return blocks.map(({ start, end }) => start === end ? clock(start) : clock(start) + '–' + clock(end));
}

const readings: Record<string, [string, string]> = {
  identity: ['Kendi tercihlerinize yer açarken ortak bir karar almak bugün daha kolay olabilir.', 'Aynı planı ikiniz de kendi istediğiniz gibi şekillendirmek isteyebilirsiniz.'],
  emotions: ['Bugün küçük bir yakınlık işareti bile ikinize de iyi gelebilir.', 'Biriniz yakınlık ararken diğeriniz biraz yalnız kalmak isteyebilir.'],
  communication: ['Bugün birinizin yarım bıraktığı fikri diğeriniz kolayca tamamlayabilir.', 'Kısa bir mesaj, bugün amaçlandığından daha sert gelebilir.'],
  attraction: ['Ortak zevkleriniz bugün daha belirgin. Basit bir plan bile keyifli gelebilir.', 'İlgi gösterme biçiminizle beklediğiniz karşılık bugün pek örtüşmeyebilir.'],
  action: ['Bugün aynı tempoyu yakalayıp ertelediğiniz bir planı hayata geçirmeniz kolaylaşabilir.', 'Biriniz hemen başlamak isterken diğeriniz aceleye gelmiş hissedebilir.'],
  philosophy: ['Yeni bir yer ya da sıra dışı bir fikir bugün ikinizin de ilgisini çekebilir.', 'Birinizin heyecan verici bulduğu bir ihtimal diğerine fazla iddialı gelebilir.'],
  responsibility: ['Ortak bir işi bölüşmek ve planınıza bağlı kalmak bugün daha kolay olabilir.', 'Biriniz için küçük bir rica olan şey diğerine ek yük gibi gelebilir.'],
  approach: ['Birlikte geçirdiğiniz ilk dakikalarda bile rahat hissetmeniz kolaylaşabilir.', 'İlk tepkiniz bugün birbirinize her zamankinden daha mesafeli gelebilir.'],
};

export function dailyWindow(yours: SharedChart, comparison: Compatibility, samples: WindowSample[], sky?: Sky) {
  if (sky?.period !== 'daily' || !samples.length) return null;
  const own = chartPoints(yours);
  // Evaluate each real pair of natal and current scores together. Subtracting two
  // independently aggregated ranges would combine incompatible birth times.
  const days = samples.map(({ points, scores, energy }) => friendUpdatesFromPoints(own, points, {
    ...comparison, energy, themes: comparison.themes.map((t, i) => ({ ...t, score: scores[i] })),
  }, sky));
  const themes = comparison.themes.flatMap(({ key, glyph, label }, i) => {
    const values = days.map(d => d.themes[i]);
    const range = scoreRange(values.map(v => v.score));
    if (!range) return [];
    const changes = values.map(v => v.score === null || v.baseline === null ? 0 : v.score - v.baseline);
    const low = Math.min(...changes), high = Math.max(...changes);
    const change = low >= 2 ? low : high <= -2 ? high : 0;
    const text = change ? readings[key][change > 0 ? 0 : 1] : null;
    return [{ key, glyph, label, range, change, text }];
  }).sort((a,b) => Math.abs(b.change) - Math.abs(a.change));
  return {
    date: days[0].date, times: localTimes(samples), themes,
    energy: scoreRange(days.map(d => d.energy)),
    summary: themes[0]?.text ?? (themes.length
      ? 'Bugün tüm saat örneklerinde aynı yönde belirgin bir değişim görünmüyor.'
      : 'Bu bilgilerle günlük bir puan hesaplanamadı. Genel yorumlarınızı Uyum sekmesinde görebilirsin.'),
  };
}

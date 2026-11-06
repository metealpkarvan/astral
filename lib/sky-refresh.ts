import { DateTime } from 'luxon';
import type { Period, Sky } from './astrology';

export const SKY_REFRESH_MS = 5 * 60 * 1000;
const calendarDay = (now:number) => DateTime.fromMillis(now,{zone:'Europe/Istanbul'}).toISODate();

export function isSkyCurrent(sky:Pick<Sky,'period'|'start'|'end'|'samples'>,period:Period,now:number):boolean {
  const start=Date.parse(sky.start),end=Date.parse(sky.end);
  return sky.period===period&&Number.isFinite(start)&&Number.isFinite(end)&&start<=now&&now<end
    &&sky.samples.length>0&&(period!=='daily'||sky.samples[0].date===calendarDay(now));
}

// A midnight refresh must use the app's calendar, not the device's time zone.
export function skyRefreshDelay(now: number): number {
  const midnight = DateTime.fromMillis(now, { zone: 'Europe/Istanbul' })
    .startOf('day').plus({ days: 1 }).toMillis();
  return Math.max(250, Math.min(SKY_REFRESH_MS, midnight - now + 250));
}

export function skyCacheKey(period: string, now: number): string {
  return `${Math.floor(now / SKY_REFRESH_MS)}:${period}`;
}

type RefreshOptions<T> = {
  load: (signal: AbortSignal) => Promise<T>;
  onStart: () => void;
  onData: (value: T) => void;
  onError: (error: unknown) => void;
  onFinish: () => void;
  visible: () => boolean;
  subscribe: (wake: () => void) => () => void;
  now?: () => number;
  schedule?: (callback: () => void, delay: number) => ReturnType<typeof setTimeout>;
  cancel?: (timer: ReturnType<typeof setTimeout>) => void;
};

// The same controller is used in the browser and with a controlled clock in tests.
export function startSkyRefresh<T>(options: RefreshOptions<T>): () => void {
  const now = options.now ?? Date.now;
  const schedule = options.schedule ?? setTimeout;
  const cancel = options.cancel ?? clearTimeout;
  let live = true;
  let request: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let requestTimer: ReturnType<typeof setTimeout> | undefined;

  function arm() {
    if (!live) return;
    if (timer !== undefined) cancel(timer);
    timer = schedule(() => {
      timer = undefined;
      if (options.visible()) void refresh();
      else arm();
    }, skyRefreshDelay(now()));
  }

  async function refresh() {
    if (!live || request) return;
    if (timer !== undefined) cancel(timer);
    const current = new AbortController();
    request = current;
    const startedDay=calendarDay(now());
    let crossedMidnight=false;
    const timeout = requestTimer = schedule(() => current.abort(), 30_000);
    options.onStart();
    try {
      const value = await options.load(current.signal);
      crossedMidnight=startedDay!==calendarDay(now());
      if (live && !current.signal.aborted && !crossedMidnight) options.onData(value);
    } catch (error) {
      crossedMidnight=startedDay!==calendarDay(now());
      if (live && !crossedMidnight) options.onError(error);
    } finally {
      cancel(timeout);
      requestTimer = undefined;
      request = undefined;
      if (live) {
        options.onFinish();
        // An old request can survive a suspended PWA or straddle midnight.
        // Don't present it as today's data or wait another five minutes.
        if(crossedMidnight&&options.visible())void refresh();
        else arm();
      }
    }
  }

  const unsubscribe = options.subscribe(() => {
    if (options.visible()) void refresh();
  });
  // Always revalidate, including a switch back to daily or a cached PWA launch.
  void refresh();
  return () => {
    live = false;
    unsubscribe();
    if (timer !== undefined) cancel(timer);
    if (requestTimer !== undefined) cancel(requestTimer);
    request?.abort();
  };
}

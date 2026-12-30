import { skyFor, type Sky, type Period } from './astrology';
import { isSkyCurrent, skyCacheKey } from './sky-refresh';

// Reuse public calculations only. At most one snapshot per period on a warm server.
const recent = new Map<Period, Sky>();
export function publicSky(period: Period, now = new Date()): Sky {
  const cached = recent.get(period);
  const time = now.getTime();
  if (cached && isSkyCurrent(cached, period, time) &&
      skyCacheKey(period, cached.generatedAt) === skyCacheKey(period, time)) return cached;
  const value = skyFor(period, now);
  recent.set(period, value);
  return value;
}

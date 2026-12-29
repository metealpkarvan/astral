export const pulseIntervalMs = 20_000;
export const onlineWindowMs = 45_000;
export type PresenceSnapshot = {
  visible: boolean;
  now: number;
  friends: { id: string; online: boolean; lastSeen: number | null }[];
};

const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('tr-TR', {
    ...options,
    timeZone: 'Europe/Istanbul',
  });
const day = format({ day: 'numeric', month: 'numeric', year: 'numeric' });
const date = format({ day: 'numeric', month: 'long', year: 'numeric' });
const time = format({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

export function lastSeenLabel(at: number, now: number) {
  const when =
    day.format(at) === day.format(now)
      ? 'bugün'
      : day.format(at) === day.format(now - 86_400_000)
        ? 'dün'
        : date.format(at);
  return 'Son görülme ' + when + ' ' + time.format(at);
}

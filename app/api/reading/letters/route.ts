import { DateTime } from 'luxon';
import { clerkClient } from '@clerk/nextjs/server';
import { getPool } from '@/lib/db';
import { calculateChart, profileSchema } from '@/lib/astrology';
import { ageAt, zone } from '@/lib/life-timeline';
import { letter } from '@/lib/life-guide';
export const maxDuration = 60;
export async function GET(req: Request) {
  const { CRON_SECRET, RESEND_API_KEY, ASTRAL_FROM } = process.env;
  if (!CRON_SECRET || req.headers.get('authorization') !== 'Bearer ' + CRON_SECRET)
    return new Response(null, { status: 401 });
  if (!RESEND_API_KEY || !ASTRAL_FROM) return new Response(null, { status: 503 });
  const today = DateTime.now().setZone(zone);
  const tomorrow = today.plus({ days: 1 });
  const pool = getPool();
  let sent = 0,
    failed = 0;
  for (const frequency of ['week', 'month'] as const) {
    if (frequency === 'week' ? tomorrow.weekday !== 1 : tomorrow.day !== 1) continue;
    const period = frequency + '-' + tomorrow.toISODate();
    const subscriptions = await pool.query(
      'SELECT s.*,p.data FROM letter_subscriptions s JOIN profiles p USING(user_id) WHERE frequency=$1 AND last_period IS DISTINCT FROM $2',
      [frequency, period],
    );
    for (const row of subscriptions.rows) {
      try {
        const profile = profileSchema.parse(JSON.parse(row.data));
        if (ageAt(profile, today.toMillis()) < 18) continue;
        const user = await (await clerkClient()).users.getUser(row.user_id);
        if (
          user.primaryEmailAddress?.verification?.status !== 'verified' ||
          user.primaryEmailAddress.emailAddress !== row.email
        )
          continue;
        const lines = letter(calculateChart(profile), today.toMillis(), frequency);
        const result = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ' + RESEND_API_KEY,
            'Content-Type': 'application/json',
            'Idempotency-Key': row.user_id + '-' + period,
          },
          body: JSON.stringify({
            from: ASTRAL_FROM,
            to: [row.email],
            subject: 'Astral · ' + lines[0],
            text:
              lines.join('\n\n') +
              '\n\nBu sembolik yorumları durdurmak için Yaşam Rehberi → Mektuplar bölümüne git. https://astral-inky.vercel.app/#reading',
          }),
          signal: AbortSignal.timeout(8000),
        });
        if (!result.ok) {
          failed++;
          continue;
        }
        await pool.query('UPDATE letter_subscriptions SET last_period=$1 WHERE user_id=$2 AND frequency=$3', [
          period,
          row.user_id,
          frequency,
        ]);
        sent++;
      } catch {
        failed++;
      }
    }
  }
  return Response.json({ sent, failed }, { status: failed ? 502 : 200 });
}

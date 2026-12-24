import { rollingCalendar } from '@/lib/event-calendar';

export async function GET() {
  return new Response(rollingCalendar(Date.now()), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="astral-gokyuzu.ics"',
      'Cache-Control': 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=3600',
    },
  });
}

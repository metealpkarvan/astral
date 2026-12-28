import type { WrappedReport } from '@/lib/wrapped';
import { eventTime } from '@/lib/sky-events';

type Hit = WrappedReport['rankings'][number]['dates'][number];
function EventList({ items }: { items: Hit[] }) {
  return (
    <ul>
      {items.map((d) => (
        <li key={d.event.id}>
          <b>
            {d.date} · {d.event.title}
          </b>
          <p>
            {d.focus}
            {d.aspect ? ' · ' + d.aspect.name : ''}
          </p>
        </li>
      ))}
    </ul>
  );
}

export function WrappedDetails({ index, report: r }: { index: number; report: WrappedReport }) {
  const top = r.rankings[0];
  const memory = r.memory;
  const events = r.rankings.flatMap((row) => row.dates).sort((a, b) => a.event.at - b.event.at);
  switch (index) {
    case 0:
      return (
        <>
          <h2>Yılın ana konuları</h2>
          <p>2026’da haritanda en sık hangi konuların gündeme geldiğine bir bak.</p>
          {r.areas.slice(0, 3).map((a) => (
            <article key={a.focus}>
              <small>
                {a.count} eşleşme · {a.peak}
              </small>
              <h3>{a.focus}</h3>
              <p>{a.reflection}</p>
            </article>
          ))}
          {r.unknown && <p>Doğum saatin bilinmediği için yorumları Güneş burcuna göre hazırladık.</p>}
        </>
      );
    case 1:
      return (
        <>
          <h2>{top?.theme ?? r.headline}</h2>
          {top && (
            <>
              <p>
                Doğum haritanda {top.point} {top.sign} burcunda. Bu yıl {top.count} gökyüzü olayında en yakın
                eşleşme bu yerleşimle oldu.
              </p>
              <article>
                <small>
                  {top.dates[0].date} · {top.dates[0].event.title}
                </small>
                <h3>{top.dates[0].focus}</h3>
                <p>{r.areas.find((area) => area.focus === top.dates[0].focus)?.reflection}</p>
              </article>
              <EventList items={events.filter((e) => e.aspect?.name === top.point)} />
            </>
          )}
        </>
      );
    case 2:
      return (
        <>
          <h2>Ay ay hikâyen</h2>
          <p>Bir ay seçerek o ay haritanla eşleşen olayları görebilirsin.</p>
          {r.months.map((n, i) => (
            <details key={i} open={i === r.peakIndex}>
              <summary>
                {eventTime(Date.UTC(2026, i, 15)).toFormat('MMMM')} <span>{n} eşleşme</span>
              </summary>
              {n ? (
                <EventList items={events.filter((e) => e.month === i)} />
              ) : (
                <p>Bu ay yakın bir eşleşme bulunmadı.</p>
              )}
            </details>
          ))}
        </>
      );
    case 3:
      return (
        <>
          <h2>{memory.date} 2026</h2>
          <article>
            <small>{eventTime(memory.event.at).toFormat('HH:mm')} · Türkiye saati</small>
            <h3>{memory.event.title}</h3>
            <p>{memory.reflection}</p>
          </article>
          {memory.aspect && <p>Bu tarihte haritandaki en yakın eşleşme {memory.aspect.name} ileydi.</p>}
          {events.length > 1 && (
            <>
              <h3>Diğer önemli tarihler</h3>
              <EventList items={[...events].sort((a, b) => b.rank - a.rank).slice(1, 4)} />
            </>
          )}
        </>
      );
    case 4:
      return (
        <>
          <h2>2027’de öne çıkanlar</h2>
          {r.future.areas.slice(0, 3).map((a) => (
            <article key={a.focus}>
              <small>
                {a.count} eşleşme · {a.peak}
              </small>
              <h3>{a.focus}</h3>
              <p>{a.outlook}</p>
            </article>
          ))}
        </>
      );
    case 5:
      return (
        <>
          <h2>Tarihlerin anlamı</h2>
          {r.future.dates.map((d) => (
            <article key={d.event.id}>
              <small>
                {d.date} · {eventTime(d.event.at).toFormat('HH:mm')} TSİ
              </small>
              <h3>{d.focus}</h3>
              <b>{d.event.title}</b>
              <p>{d.personal}</p>
            </article>
          ))}
        </>
      );
    case 6:
      return (
        <>
          <h2>Kartının hikâyesi</h2>
          <p>{r.story}</p>
          <article>
            <small>Öne çıkan gün · {memory.date}</small>
            <h3>{memory.event.title}</h3>
            <p>{memory.reflection}</p>
          </article>
          <article>
            <h3>Kartında ne var?</h3>
            <p>
              Yılın teması, öne çıkan tarih ve burçların. Adın, doğum tarihin, saatin ve doğum yerin
              paylaşılmaz.
            </p>
          </article>
        </>
      );
    default:
      return (
        <>
          <h2>Tam sıralaman</h2>
          <p>
            Her olay için en yakın eşleşmeyi bir kez saydık. Sayılar eşitse özel tarih seçiminde daha yüksek
            puan alan olay öne geçiyor.
          </p>
          {r.rankings.map((row, i) => (
            <details key={row.point} open={i === 0}>
              <summary>
                {i + 1}. {row.point} · {row.sign} <span>{row.count} eşleşme</span>
              </summary>
              <h3>{row.theme}</h3>
              <EventList items={[...row.dates].sort((a, b) => a.event.at - b.event.at)} />
            </details>
          ))}
        </>
      );
  }
}

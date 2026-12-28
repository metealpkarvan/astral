import type { WrappedReport } from '@/lib/wrapped';

const ink = '#161222';
const lime = '#d4fc54';
const pink = '#ff8ed8';
const blue = '#5531fb';
const cream = '#fff8df';
const orange = '#ff622a';

function Cover({ i }: { i: number }) {
  const colors = [pink, blue, orange, ink, '#ae92ff'];
  const accent = [ink, lime, ink, pink, blue][i];
  return (
    <g transform="translate(59 7)">
      <rect width="46" height="46" fill={colors[i]} />
      <g transform="translate(23 23)" fill={accent}>
        {i === 0 &&
          Array.from({ length: 12 }, (_, k) => (
            <ellipse key={k} rx="4" ry="21" transform={'rotate(' + k * 15 + ')'} />
          ))}
        {i === 1 &&
          Array.from({ length: 6 }, (_, k) => (
            <circle key={k} r={20 - k * 3} fill="none" stroke={accent} strokeWidth="1.5" />
          ))}
        {i === 2 && <path d="M0,-23 Q0,0 23,0 Q0,0 0,23 Q0,0 -23,0 Q0,0 0,-23" />}
        {i === 3 &&
          Array.from({ length: 8 }, (_, k) => (
            <ellipse
              key={k}
              rx="21"
              ry="8"
              fill="none"
              stroke={accent}
              transform={'rotate(' + k * 22.5 + ')'}
            />
          ))}
        {i === 4 && <path d="M-20 -4H-5V-20H5V-4H20V5H5V20H-5V5H-20Z" transform="rotate(-30)" />}
        {i % 2 === 0 && <circle r="4" fill={colors[i]} />}
      </g>
    </g>
  );
}

// This same vector poster is used for display and the downloadable PNG.
export function WrappedChart({ report: r }: { report: WrappedReport }) {
  const list = r.rankings.slice(0, 5);
  const peaks = r.peakMonths.length > 2 ? r.peakMonths.length + ' ay eşit' : r.peakMonths.join(' + ');
  const summary = list
    .map((row, i) => i + 1 + '. ' + row.point + ' ' + row.sign + ', ' + row.count + ' eşleşme')
    .join('. ');
  return (
    <svg
      className="aw-ranking"
      viewBox="0 0 360 540"
      xmlns="http://www.w3.org/2000/svg"
      fontFamily="Arial, sans-serif"
      fill={ink}
      role="img"
      aria-label={
        '2026 enlerin. ' + summary + '. En yoğun dönem ' + peaks + '. Öne çıkan tarih ' + r.memory.date
      }
    >
      <rect width="360" height="540" fill={lime} />
      <g transform="translate(312 46) rotate(-23)">
        <circle r="92" fill={blue} />
        {Array.from({ length: 29 }, (_, i) => (
          <ellipse
            key={i}
            rx="90"
            ry="35"
            transform={'rotate(' + i * 6.2 + ')'}
            fill="none"
            stroke={pink}
            strokeWidth="1.6"
          />
        ))}
        <circle r="33" fill={ink} />
        <circle r="25" fill={orange} />
        <path fill={cream} d="M0-21Q2-2 20 0Q2 2 0 21Q-2 2-20 0Q-2-2 0-21" />
      </g>
      <text x="19" y="21" fontSize="11" fontWeight="bold" letterSpacing="2">
        ASTRAL ✦ 2026
      </text>
      <text x="15" y="80" fontWeight="900" letterSpacing="-5" fontSize="67">
        Enlerin
      </text>
      <text x="20" y="104" fontSize="12" fontWeight="bold">
        Haritanda öne çıkanlar
      </text>
      <path d="M0 116H360V426H0Z" fill={cream} />
      <path d="M266 104L340 98L342 124L268 130Z" fill={ink} />
      <text
        x="304"
        y="118"
        transform="rotate(-5 304 118)"
        fill={cream}
        fontSize="10"
        fontWeight="bold"
        textAnchor="middle"
        letterSpacing=".65"
      >
        EŞLEŞME
      </text>
      {list.map(({ point, sign, count }, i) => (
        <g key={point} transform={'translate(0 ' + (121 + 60 * i) + ')'}>
          {i > 0 && <path d="M18 0H342" stroke={ink} opacity=".24" />}
          <text x="18" y="42" fontWeight="900" letterSpacing="-2" fontSize="31">
            {'0' + (i + 1)}
          </text>
          <Cover i={i} />
          <text x="118" y="29" fontSize="22" fontWeight="bold" letterSpacing="-.8">
            {point}
          </text>
          <text x="119" y="45" fontSize="13">
            {sign}
          </text>
          <rect x="247" y="27" width="54" height="7" fill="#dedaca" rx="3.5" />
          <rect x="247" y="27" width={(54 * count) / list[0].count} height="7" fill={blue} rx="3.5" />
          <text x="339" y="39" textAnchor="end" fontWeight="bold" fontSize="24">
            {count}
          </text>
        </g>
      ))}
      {list.length === 0 && (
        <text x="20" y="165">
          Bu yıl yakın eşleşme yok.
        </text>
      )}
      <rect y="426" width="360" height="78" fill={pink} />
      <path d="M208 438V492" stroke={ink} opacity=".45" />
      <g fontWeight="bold">
        <text x="18" y="449" fontSize="10" letterSpacing="1">
          EN YOĞUN DÖNEM
        </text>
        <text x="18" y="481" fontSize={peaks.length > 14 ? 17 : 21} letterSpacing="-.8">
          {peaks || '—'}
        </text>
        <text x="223" y="449" fontSize="10" letterSpacing=".8">
          ÖNE ÇIKAN TARİH
        </text>
        <text x="223" y="481" fontSize="21" letterSpacing="-.8">
          {r.memory.date}
        </text>
      </g>
      <rect y="504" width="360" height="36" fill={ink} />
      <text x="18" y="527" fontSize="12" fill={cream} fontWeight="bold">
        {r.total} eşleşme · {r.scanned} olay
      </text>
      <text
        x="340"
        y="528"
        fontSize="19"
        fontFamily="Georgia,serif"
        fontStyle="italic"
        textAnchor="end"
        fill={lime}
      >
        Astral Wrapped
      </text>
    </svg>
  );
}

import type { SharedChart } from '@/lib/social';
import { signs } from '@/lib/astrology';

const colors: Record<string, string> = { Ateş: '#e69879', Toprak: '#a5bda1', Hava: '#bdc1e5', Su: '#79b5cf' };
export function ElementChart({ chart }: { chart: SharedChart }) {
  const points = chart.positions.slice(0, 7).filter((p) => !chart.unknownTime || p.name !== 'Ay');
  const rows = Object.keys(colors).map((label) => ({
    label,
    color: colors[label],
    members: points.filter((p) => signs[p.sign].element === label),
  }));
  const total = points.length;
  if (!total) return null;
  const step = 360 / total;
  return (
    <figure className="av-elements">
      <figcaption className="mono-label">Element dağılımı</figcaption>
      <div className="av-elements-layout">
        <svg viewBox="0 0 164 164" aria-hidden="true">
          {Array.from({ length: 60 }, (_, i) => (
            <path
              key={i}
              transform={`rotate(${i * 6} 82 82)`}
              d={i % 5 ? 'M82 3v3' : 'M82 2v6'}
              stroke={i % 5 ? '#aea691' : '#504e47'}
            />
          ))}
          {rows
            .flatMap((row) => row.members.map((p) => ({ color: row.color, p })))
            .map(({ color, p }, i) => (
              <circle
                key={p.name}
                cx="82"
                cy="82"
                r="61"
                fill="none"
                stroke={color}
                strokeWidth="17"
                strokeDasharray={`${((step - 2) * Math.PI * 61) / 180} 400`}
                transform={`rotate(${i * step - 89} 82 82)`}
              />
            ))}
          <circle cx="82" cy="82" r="47" stroke="#383735" fill="none" />
          <text
            x="82"
            y="89"
            textAnchor="middle"
            fontSize="46"
            fontFamily="Instrument Serif,serif"
            fill="currentColor"
          >
            {total}
          </text>
          <text x="82" y="106" textAnchor="middle" fontSize="9" letterSpacing="1.1" fill="#bebdb9">
            GÖK CİSMİ
          </text>
        </svg>
        <ul>
          {rows.map(({ members, label, color }) => (
            <li key={label}>
              <span>
                <i style={{ background: color }} />
                {label}
              </span>
              <span
                className="av-glyphs"
                aria-label={members.map((m) => m.name).join(', ') || 'Yerleşim yok'}
              >
                {members.map((p) => p.glyph).join(' ') || '–'}
              </span>
              <b>{members.length}</b>
            </li>
          ))}
        </ul>
      </div>
      {chart.unknownTime && <small>Doğum saati bilinmediği için Ay hesaba katılmadı.</small>}
    </figure>
  );
}

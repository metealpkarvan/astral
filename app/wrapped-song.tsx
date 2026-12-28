import { useId } from 'react';
import type { WrappedReport } from '@/lib/wrapped';

export function SongSlide({ report: r, name }: { report: WrappedReport; name: string }) {
  const uid = useId().replaceAll(':', '');
  const id = (part: string) => 'url(#' + uid + part + ')';
  const phase = r.memory.event.sign;
  const colors = [
    ['#ff7a3c', '#fc2d61'],
    ['#fc6b9e', '#9a48fc'],
    ['#ead355', '#ff5533'],
    ['#7effeb', '#4364fc'],
  ][phase % 4];
  return (
    <>
      <div className="aw-song-heading">
        <b>2026</b> <em>bir şarkı olsaydı…</em>
      </div>
      <svg viewBox="0 0 354 252" xmlns="http://www.w3.org/2000/svg" className="aw-record" aria-hidden="true">
        <defs>
          <linearGradient id={uid + 'black'} x1=".15" y1=".1" x2=".85" y2=".85">
            <stop stopColor="#10101a" />
            <stop offset=".45" stopColor="#070611" />
            <stop offset=".62" stopColor="#4a435a" />
            <stop offset=".82" stopColor="#101018" />
          </linearGradient>
          <linearGradient id={uid + 'sleeve'} x1="0" x2=".3" y2="1">
            <stop stopColor="#321489" />
            <stop offset=".35" stopColor="#7136f5" />
            <stop offset=".72" stopColor={colors[1]} />
            <stop offset="1" stopColor={colors[0]} />
          </linearGradient>
          <linearGradient id={uid + 'sun'} x1=".5" x2=".5" y2="1">
            <stop stopColor="#fffccd" />
            <stop offset=".6" stopColor={colors[0]} />
            <stop offset="1" stopColor={colors[1]} />
          </linearGradient>
          <clipPath id={uid + 'clip'}>
            <rect width="204" height="204" />
          </clipPath>
        </defs>
        <g transform="translate(240 127)">
          <circle r="102" fill={id('black')} stroke="#06050b" strokeWidth="2" />
          {Array.from({ length: 31 }, (_, i) => (
            <circle
              key={i}
              r={40 + i * 1.93}
              stroke="#bdb6ed"
              strokeOpacity={i % 5 ? 0.19 : 0.35}
              fill="none"
              strokeWidth=".5"
            />
          ))}
          <g className="aw-record-label">
            <circle r="36" fill="#f9b6ed" />
            <circle r="32" fill="none" stroke="#150c2f" />
            <path d="M0-30Q1-3 28 0Q1 3 0 30Q-1 3-28 0Q-1-3 0-30" fill="#110722" />
            <circle r="4" fill="#ffefc7" />
          </g>
        </g>
        <g transform="translate(21 21) rotate(-7 102 102)" clipPath={id('clip')}>
          <rect width="204" height="204" fill={id('sleeve')} />
          <circle cx="102" cy="112" r="61" fill={id('sun')} />
          {Array.from({ length: 6 }, (_, i) => (
            <ellipse
              key={i}
              cx="102"
              cy="112"
              rx={73 + i * 9}
              ry={73 + i * 9}
              stroke="#ffe1c9"
              strokeWidth=".65"
              fill="none"
              opacity=".52"
            />
          ))}
          <path d="M-4 148Q41 103 112 157Q167 96 215 131V206H-4Z" fill="#160c35" />
          {Array.from({ length: 15 }, (_, i) => (
            <path
              key={i}
              d={
                'M-5 ' +
                (135 + i * 5) +
                'Q42 ' +
                (95 + i * 9) +
                ' 116 ' +
                (150 + i * 4) +
                'Q176 ' +
                (98 + i * 6) +
                ' 215 ' +
                (122 + i * 6)
              }
              stroke="#ffb9e5"
              strokeWidth=".85"
              fill="none"
            />
          ))}
          <path d="M155 39Q157 64 181 66Q157 67 155 94Q154 67 129 66Q154 64 155 39" fill="#fffacc" />
          <text
            x="12"
            y="20"
            fill="#fffbe8"
            fontSize="10"
            fontFamily="Arial,sans-serif"
            fontWeight="bold"
            letterSpacing="3"
          >
            ASTRAL
          </text>
          <text x="191" y="20" textAnchor="end" fill="#fffbe8" fontSize="10" fontFamily="monospace">
            26 / {String(phase + 1).padStart(2, '0')}
          </text>
        </g>
      </svg>
      <div className="aw-track">
        <h2>{r.song.title}</h2>
        <p>{r.song.artist}</p>
      </div>
      <blockquote>
        <b>{name},</b> {r.song.note}
      </blockquote>
    </>
  );
}

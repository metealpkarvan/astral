import { useId } from 'react';

const sparkle = 'M0-22Q2-2 18 0Q2 2 0 22Q-2 2-18 0Q-2-2 0-22';
const palettes = [
  ['#ff6b38', '#ffb59c', '#bc81ff', '#3510b4'],
  ['#f7ffac', '#ff682b', '#ffbae8', '#83005d'],
  ['#ffffcb', '#ffcaa8', '#d499ff', '#3314b0'],
  ['#fffcd0', '#fff846', '#ff6326', '#971040'],
  ['#effeb7', '#b5ff50', '#7cadfc', '#4204f8'],
  ['#fdffbc', '#ff7d58', '#fe89e6', '#6430f9'],
];

export function WrappedArt({ mode, seed = 0 }: { mode: number; seed?: number }) {
  const id = useId().replaceAll(':', '');
  const [a, b, c, d] = palettes[mode % palettes.length];
  const orbit = mode === 1,
    eclipse = mode === 3,
    wave = mode === 4;
  const fill = (name: string) => 'url(#' + id + name + ')';
  return (
    <svg className="aw-art" xmlns="http://www.w3.org/2000/svg" viewBox="-210 -198 420 396" aria-hidden="true">
      <defs>
        <linearGradient id={id + 'line'} x1="0" x2="1" y1="0" y2=".65">
          <stop stopColor={a} />
          <stop offset=".4" stopColor={b} />
          <stop offset=".73" stopColor={c} />
          <stop offset="1" stopColor={d} />
        </linearGradient>
        <radialGradient id={id + 'ball'} cx=".26" cy=".2" r=".85">
          <stop stopColor={a} />
          <stop offset=".4" stopColor={b} />
          <stop offset=".75" stopColor={d} />
          <stop offset="1" stopColor="#180c2a" />
        </radialGradient>
        <radialGradient id={id + 'glow'}>
          <stop stopColor={b} stopOpacity=".9" />
          <stop offset=".56" stopColor={b} stopOpacity={eclipse ? 1 : 0.45} />
          <stop offset="1" stopColor={d} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle r="197" fill={fill('glow')} />
      <g className="aw-orbits" fill="none" stroke={fill('line')} strokeWidth={wave ? 2.6 : 1.6}>
        {Array.from({ length: orbit ? 16 : 80 }, (_, i) => {
          if (orbit) return <ellipse key={i} rx={133 + i * 4} ry={18 + i * 2.3} transform="rotate(-27)" />;
          if (eclipse)
            return (
              <path key={i} d={'M0 -103V-' + (125 + ((i * 37) % 62))} transform={'rotate(' + i * 4.5 + ')'} />
            );
          const offset = (wave ? 45 : 22) * Math.sin((i * Math.PI * (wave ? 4 : 6)) / 80);
          return (
            <ellipse
              key={i}
              cx={offset}
              rx={wave ? 135 : 153}
              ry={wave ? 49 : 74 + (seed % 4) * 4}
              transform={'rotate(' + (i * 4.5 + seed * 9) + ')'}
            />
          );
        })}
      </g>
      {eclipse ? (
        <>
          <circle r="108" fill="#170e22" stroke={a} strokeWidth="2" />
          <circle r="107" cx="4" cy="2" fill="#170e22" />
          <path transform="translate(-79 -73) scale(1.6)" fill="#fff" d={sparkle} />
        </>
      ) : (
        <>
          <circle r={orbit ? 99 : 58} fill={fill('ball')} />
          {orbit && (
            <g transform="rotate(-27)" fill="none" stroke={a}>
              {Array.from({ length: 9 }, (_, i) => (
                <path key={i} d={'M-161 0 a161 ' + (22 + i * 3) + ' 0 0 0 322 0'} />
              ))}
            </g>
          )}
        </>
      )}
      <g fill="#ffffde">
        <path d={sparkle} transform="translate(127 -113) scale(1.35)" />
        <path d={sparkle} transform="translate(-139 94) scale(.95)" />
        <path d={sparkle} transform="translate(-156 -73) scale(.47)" />
        <path d={sparkle} transform="translate(102 147) scale(.45)" />
      </g>
      <circle r="9" cx="-98" cy="-138" fill={fill('ball')} />
      <circle r="16" cx="154" cy="64" fill={fill('ball')} />
    </svg>
  );
}

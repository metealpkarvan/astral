'use client';
import { useState } from 'react';
import { tarotDeck, type Draw } from '@/lib/tarot';
import type { TarotInterpretation } from '@/lib/tarot-reading';

// Emblems on a 48-unit grid, in deck order followed by the four minor suits.
const seals = [
  'M4 35L14 20l6 7L33 9l12 26H4M28 16l5 4 4-4M8 10h8m-4-4v8',
  'M24 24C-4-12-4 60 24 24S52 60 24 24M24 4v8m0 24v8',
  'M31 5A20 20 0 1 0 43 33A21 21 0 0 1 31 5M31 13v12m-6-6h12',
  'M24 32a13 13 0 1 1 .1 0M24 32v12m-6-5h12M14 14l10 8 10-8',
  'M5 12l10 10 9-16 9 16 10-10-5 24H10ZM10 31h28m-27 10h26',
  'M24 5v38m-8-33h16M11 17h26M7 25h34M17 43h14',
  'M24 41C-18 14 14-4 24 15C34-4 66 14 24 41ZM24 15v26',
  'M7 12h34l-5 21H12ZM13 40a4 4 0 1 0 .1-8M35 40a4 4 0 1 0 .1-8M24 28V3m-6 7 6-7 6 7',
  'M24 6l17 18-17 18L7 24ZM14 24q10-13 20 0-10 13-20 0M24 20v8',
  'M13 13h22l-3 25H16ZM18 13Q24-4 30 13M18 42h12M24 18l4 9-4 6-4-6Z',
  'M24 5a19 19 0 1 0 .1 0M5 24h38M24 5v38M11 11l26 26M37 11 11 37',
  'M24 4v37M14 42h20M5 13h38M11 13 3 28q8 10 16 0Zm26 0-8 15q8 10 16 0ZM3 28h16m10 0h16',
  'M7 5h34M24 5v18l-11 7m11-14 10-6-10-5M13 25h22M24 29a7 7 0 1 0 .1 0',
  'M14 34C-6 4 54 4 34 34L32 41H16ZM17 20a4 4 0 1 0 .1 8A4 4 0 1 0 17 20M31 20a4 4 0 1 0 .1 8A4 4 0 1 0 31 20M21 35v6m6-6v6',
  'M6 9h36L24 40ZM6 39h36L24 8Z',
  'M24 43 12 17l22 1ZM12 17Q3 16 5 5q4 9 14 5m15 8Q45 16 43 5q-4 9-14 5M17 24l7 4 7-4',
  'M26 3 12 25h12l-4 19 17-26H25Z',
  'M24 1 28 15 40 8 33 20 47 24 33 28 40 40 28 33 24 47 20 33 8 40 15 28 1 24 15 20 8 8 20 15Z',
  'M24 4a20 20 0 1 0 .1 0M24 4Q0 24 24 44M31 15v18M24 24h14',
  'M24 8a16 16 0 1 0 .1 0M17 21h2m10 0h2M18 29q6 6 12 0',
  'M6 19h11L39 7v32L17 27H6ZM17 19v8M29 13v20M7 8l6 5m-6 27 6-6',
  'M24 4a20 20 0 1 0 .1 0M24 4C9 12 9 36 24 44 39 36 39 12 24 4M4 24h40M8 12q16 10 32 0M8 36q16-10 32 0',
  'M13 43 33 5l4 2-20 38ZM23 24Q11 22 14 11q8 2 9 13M24 30q6-10 14-6-3 9-14 6',
  'M8 8h32Q39 28 24 29 9 28 8 8ZM24 29v11M13 41h22M9 13h30',
  'M24 2l5 9-2 20h-6l-2-20ZM12 31h24M24 31v11m-4 0h8',
  'M24 4a20 20 0 1 0 .1 0M24 7l10 30L8 18h32L14 37Z',
];
const roman = '0 I II III IV V VI VII VIII IX X XI XII XIII XIV XV XVI XVII XVIII XIX XX XXI'.split(' ');
function Face({ id, reversed }: Draw) {
  const major = id < 22,
    suit = Math.floor((id - 22) / 14),
    rank = (id - 22) % 14;
  const shade = major ? id % 4 : suit;
  const ink = ['#efbd86', '#b9d8ea', '#cfbfea', '#dcd6a8'][shade];
  const base = ['#381f20', '#162d36', '#27213e', '#293023'][shade];
  return (
    <svg viewBox="0 0 112 180" fill="none" stroke={ink} strokeWidth=".8" aria-hidden="true">
      <g transform={reversed ? 'rotate(180 56 90)' : undefined}>
        <rect x="1" y="1" width="110" height="178" rx="4" fill={base} />
        <path d="M6 22Q22 22 22 6H90Q90 22 106 22V158Q90 158 90 174H22Q22 158 6 158Z" />
        <path
          d="M11 144V69a45 45 0 0 1 90 0v75M11 150Q54 115 101 150M11 155Q54 120 101 155M16 158Q54 126 96 158M20 162Q54 132 92 162"
          opacity=".6"
        />
        <g stroke="none" fill={ink}>
          <text x="56" y="20" textAnchor="middle" fontFamily="Georgia,serif" fontSize="13">
            {major
              ? roman[id]
              : ['A', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'U', 'Ş', 'Q', 'K'][rank]}
          </text>
          {[
            [12, 12],
            [100, 12],
            [12, 168],
            [100, 168],
            [56, 156],
            [28, 120],
            [84, 120],
            [56, 38],
          ].map(([x, y]) => (
            <path
              key={x + ',' + y}
              transform={`translate(${x} ${y})`}
              d="M0-6 1.2-1.3 5 0 1.2 1.3 0 6-1.2 1.3-5 0-1.2-1.3Z"
            />
          ))}
        </g>
        {Array.from({ length: 48 }, (_, i) => (
          <path key={i} transform={`rotate(${i * 7.5} 56 82)`} d={i % 4 ? 'M56 45v6' : 'M56 40v11'} />
        ))}
        <circle cx="56" cy="82" r="30" />
        <path
          d={seals[major ? id : 22 + suit]}
          transform="translate(32 58)"
          strokeWidth="1.8"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <path d="M13 127 31 99 59 127 78 108 99 127M12 133 31 109 48 126M67 128 78 117 100 134" fill={base} />
      </g>
    </svg>
  );
}
export function TarotSpread({ draws, reading }: { draws: Draw[]; reading: TarotInterpretation }) {
  const [choice, setChoice] = useState(0);
  const index = reading.cards[choice] ? choice : 0;
  const card = reading.cards[index];
  if (!card) return null;
  const single = reading.cards.length === 1;
  return (
    <div className={'av-spread' + (single ? ' av-single' : '')}>
      <div className="av-faces" role="group" aria-label="Kartın yorumunu seç">
        {reading.cards.map((c, i) => {
          const content = (
            <>
              <Face {...draws[i]} />
              <span>{c.position}</span>
              <small>
                {c.name}
                {c.reversed ? ' ↓' : ''}
              </small>
            </>
          );
          return single ? (
            <div key={c.position}>{content}</div>
          ) : (
            <button
              key={c.position}
              aria-pressed={i === index}
              aria-label={c.position + ' · ' + c.name + (c.reversed ? ' ters' : ' düz')}
              onClick={() => setChoice(i)}
            >
              {content}
            </button>
          );
        })}
      </div>
      <section aria-live="polite" className="av-meaning">
        <small>
          {card.reversed ? 'Ters' : 'Düz'} · {tarotDeck[draws[index].id].keyword}
        </small>
        <h3>{card.name}</h3>
        <p>{card.meaning}</p>
        {card.context && <p>{card.context}</p>}
      </section>
    </div>
  );
}

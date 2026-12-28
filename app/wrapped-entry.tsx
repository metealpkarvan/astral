import { ArrowUpRight } from 'lucide-react';

export function WrappedEntry({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="aw-entry" onClick={onOpen}>
      <svg aria-hidden="true" viewBox="-75 -75 150 150">
        {Array.from({ length: 32 }, (_, i) => (
          <ellipse
            key={i}
            rx="72"
            ry="31"
            transform={'rotate(' + i * 5.625 + ')'}
            stroke={i % 2 ? '#ff9257' : '#d9b3ff'}
            fill="none"
          />
        ))}
        <path d="M0-27Q2-2 27 0Q2 2 0 27Q-2 2-27 0Q-2-2 0-27" fill="#f8ffb7" />
      </svg>
      <span>
        <b>
          2026 <i>Wrapped</i>
        </b>
        <small>Yılın özeti ve 2027 rehberin</small>
      </span>
      <ArrowUpRight aria-hidden="true" size={23} />
    </button>
  );
}

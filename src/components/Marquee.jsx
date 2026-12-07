import React from 'react';
import { PRESS_QUOTES } from '../config/theme';

/**
 * Small colourful vector fruit icon separators tailored to SQUEEZI's 4 flavours.
 */
function MiniFruitIcon({ flavourId }) {
  if (flavourId === 'mango') {
    return (
      <svg width="42" height="42" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="shrink-0 w-8 h-8 sm:w-10 sm:h-10">
        <ellipse cx="24" cy="24" rx="15" ry="19" transform="rotate(-18 24 24)" fill="#FF7A1A" stroke="#14101C" strokeWidth="2.8" />
        <ellipse cx="24" cy="24" rx="11" ry="15" transform="rotate(-18 24 24)" fill="#FFD21F" />
        <path d="M26 7 C33 3 39 7 37 14 C32 14 28 12 26 7 Z" fill="#22B565" stroke="#14101C" strokeWidth="2.2" />
      </svg>
    );
  }

  if (flavourId === 'watermelon-mint') {
    return (
      <svg width="44" height="40" viewBox="0 0 52 44" fill="none" aria-hidden="true" className="shrink-0 w-9 h-8 sm:w-11 sm:h-10">
        <path d="M26 5 L47 33 C36 42 16 42 5 33 Z" fill="#1E9146" stroke="#14101C" strokeWidth="2.8" strokeLinejoin="round" />
        <path d="M26 8 L43 30 C34 37 18 37 9 30 Z" fill="#F4FFE8" />
        <path d="M26 11 L40 28 C32 34 20 34 12 28 Z" fill="#FF3864" />
        <circle cx="26" cy="22" r="1.8" fill="#14101C" />
        <circle cx="20" cy="26" r="1.8" fill="#14101C" />
        <circle cx="32" cy="26" r="1.8" fill="#14101C" />
      </svg>
    );
  }

  const isLime = flavourId === 'lime-kick';
  const rind = isLime ? '#2E991F' : '#FF5E00';
  const flesh = isLime ? '#B6FF2E' : '#FF8A1F';
  return (
    <svg width="42" height="42" viewBox="0 0 48 48" fill="none" aria-hidden="true" className="shrink-0 w-8 h-8 sm:w-10 sm:h-10">
      <circle cx="24" cy="24" r="20" fill={rind} stroke="#14101C" strokeWidth="2.8" />
      <circle cx="24" cy="24" r="16" fill="#FFF6E0" />
      <circle cx="24" cy="24" r="13.5" fill={flesh} />
      <line x1="10.5" y1="24" x2="37.5" y2="24" stroke="#FFF6E0" strokeWidth="2" />
      <line x1="24" y1="10.5" x2="24" y2="37.5" stroke="#FFF6E0" strokeWidth="2" />
      <line x1="14.5" y1="14.5" x2="33.5" y2="33.5" stroke="#FFF6E0" strokeWidth="2" />
      <line x1="33.5" y1="14.5" x2="14.5" y2="33.5" stroke="#FFF6E0" strokeWidth="2" />
      <circle cx="24" cy="24" r="3" fill="#FFF6E0" />
    </svg>
  );
}

function MarqueeRow({ groupKey }) {
  return (
    <div className="flex items-center shrink-0">
      {PRESS_QUOTES.map((item, idx) => (
        <div
          key={`${groupKey}-${idx}`}
          className="flex items-center shrink-0 gap-6 sm:gap-10 pr-6 sm:pr-10"
        >
          <blockquote className="flex items-baseline gap-3.5 sm:gap-5">
            <span className="font-display font-black text-2xl sm:text-4xl lg:text-[3rem] tracking-[-0.03em] text-[#FFF6E0] whitespace-nowrap">
              {item.quote}
            </span>
            <cite className="not-italic font-mono text-[10px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[#FFF6E0]/65 whitespace-nowrap">
              {item.source}
            </cite>
          </blockquote>

          <MiniFruitIcon flavourId={item.flavourId} />
        </div>
      ))}
    </div>
  );
}

const DECOR_BUBBLES = [
  { left: '8%', top: '78%', size: 10, dur: '7.2s', delay: '0s' },
  { left: '24%', top: '64%', size: 14, dur: '8.4s', delay: '1.4s' },
  { left: '46%', top: '84%', size: 8, dur: '6.8s', delay: '0.6s' },
  { left: '68%', top: '70%', size: 12, dur: '7.9s', delay: '2.1s' },
  { left: '88%', top: '76%', size: 10, dur: '8.8s', delay: '1.1s' },
];

/**
 * Dark-green infinite horizontal press quote marquee with fruit separators.
 * Pauses smoothly on hover/focus and stops motion under prefers-reduced-motion.
 */
export default function Marquee() {
  return (
    <section
      aria-label="Press quotes and testimonials"
      className="relative z-30 w-full bg-[#0A2E1F] text-[#FFF6E0] py-16 sm:py-22 lg:py-28 overflow-hidden"
    >
      {/* Subtle rising bubbles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {DECOR_BUBBLES.map((b, idx) => (
          <span
            key={idx}
            className="animate-bubble absolute rounded-full border border-[#FFF6E0]/30 bg-[#FFF6E0]/8"
            style={{
              left: b.left,
              top: b.top,
              width: b.size,
              height: b.size,
              '--dur': b.dur,
              '--delay': b.delay,
            }}
          />
        ))}
      </div>

      <div className="marquee-wrapper relative z-10 w-full overflow-x-clip">
        <div className="marquee-track items-center">
          <MarqueeRow groupKey="a" />
          <MarqueeRow groupKey="b" />
        </div>
      </div>
    </section>
  );
}

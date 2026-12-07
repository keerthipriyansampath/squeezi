import React, { useId } from 'react';
import { BRAND } from '../config/theme';
import { useElementParallax } from '../hooks/useMouseParallax';

/**
 * HTML/CSS rotating circular scalloped sticker badge ("100% real fruit")
 * layered cleanly above the 3D can canvas for crisp graphic contrast.
 */
export default function RealFruitBadge({ reducedMotion = false, className = '' }) {
  const uid = useId();
  const parallaxRef = useElementParallax(18, reducedMotion);

  const points = 18;
  const cx = 60;
  const cy = 60;
  const rOuter = 56;
  const rInner = 49;

  let pathD = '';
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points;
    const r = i % 2 === 0 ? rOuter : rInner;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    pathD += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)} `;
  }
  pathD += 'Z';

  return (
    <div
      ref={parallaxRef}
      className={`pointer-events-none select-none w-[90px] h-[90px] sm:w-[108px] sm:h-[108px] lg:w-[118px] lg:h-[118px] ${className}`}
      aria-label="100% real fruit"
    >
      <svg
        viewBox="0 0 120 120"
        className="w-full h-full overflow-visible drop-shadow-[4px_4px_0px_#14101C]"
      >
        <defs>
          <path
            id={`badge-ring-${uid}`}
            d="M 60, 60 m -38, 0 a 38,38 0 1,1 76,0 a 38,38 0 1,1 -76,0"
          />
        </defs>
        <path
          d={pathD}
          fill="#FFF6E0"
          stroke="#14101C"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <g className="animate-badge-spin origin-[60px_60px]">
          <text
            fill="#14101C"
            fontSize="7.8"
            fontFamily="Space Mono, monospace"
            fontWeight="700"
            letterSpacing="1.8"
          >
            <textPath href={`#badge-ring-${uid}`} startOffset="0%">
              {BRAND.badgeRing}
            </textPath>
          </text>
        </g>
        <text
          x="60"
          y="58"
          textAnchor="middle"
          fill="#14101C"
          fontFamily="Unbounded, sans-serif"
          fontWeight="900"
          fontSize="18.5"
        >
          {BRAND.badgeTop}
        </text>
        <text
          x="60"
          y="72"
          textAnchor="middle"
          fill="#14101C"
          fontFamily="Space Mono, monospace"
          fontWeight="700"
          fontSize="8.2"
          letterSpacing="0.8"
        >
          {BRAND.badgeBottom}
        </text>
      </svg>
    </div>
  );
}

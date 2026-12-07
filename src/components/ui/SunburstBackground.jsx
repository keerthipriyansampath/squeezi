import React from 'react';

/**
 * Radial sunburst conic ray pattern positioned behind the can.
 * Matches active flavour ray colour seamlessly.
 */
export function SunburstBackground({
  rayColor = 'rgba(232, 186, 0, 0.34)',
  centerX = '50%',
  centerY = '48%',
  className = '',
}) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div
        className="sunburst-rays absolute w-[220vmax] h-[220vmax] rounded-full transition-opacity duration-500"
        style={{
          left: centerX,
          top: centerY,
          '--ray-color': rayColor,
        }}
      />
    </div>
  );
}

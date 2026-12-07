import React from 'react';
import { FLAVOURS } from '../config/theme';

export default function FlavourPicker({ activeFlavourId, onSelectFlavour }) {
  return (
    <div className="flex flex-col lg:items-end gap-2.5 w-full lg:w-auto">
      <span className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-[#14101C]/80">
        PICK A FLAVOUR / OR TAP THE CAN
      </span>

      <div
        role="radiogroup"
        aria-label="Choose a SQUEEZI flavour"
        className="grid grid-cols-2 gap-2.5 w-full sm:w-auto"
      >
        {FLAVOURS.map((flavour) => {
          const isSelected = flavour.id === activeFlavourId;
          return (
            <button
              key={flavour.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectFlavour(flavour.id)}
              className={`brutal-btn-sm rounded-full h-[42px] px-3.5 sm:px-4 flex items-center gap-2 font-sans font-bold text-xs sm:text-[13.5px] whitespace-nowrap ${
                isSelected
                  ? 'bg-[#14101C] text-[#FFF6E0]'
                  : 'bg-[#FFF6E0] text-[#14101C]'
              }`}
            >
              <span
                className="w-3.5 h-3.5 rounded-full border-[1.8px] border-[#14101C] shrink-0"
                style={{ backgroundColor: flavour.dotColor }}
              />
              <span>{flavour.name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

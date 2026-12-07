import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { BRAND, FLAVOURS, NAV_LINKS } from '../config/theme';

export default function Navbar({
  activeFlavour,
  onSelectFlavour,
  onNavigate,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (e, href, label) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate?.(href, label);
  };

  return (
    <header className="fixed top-3.5 sm:top-4 left-0 right-0 z-50 px-3.5 sm:px-8 lg:px-10 pointer-events-none">
      <nav
        aria-label="Primary navigation"
        className="pointer-events-auto mx-auto max-w-[1360px] h-[54px] sm:h-[60px] rounded-full bg-[#FFF6E0] brutal-pill px-4 sm:px-6 lg:px-7 flex items-center justify-between gap-3"
      >
        {/* Left: SQUEEZI Logo */}
        <a
          href="#top"
          onClick={(e) => handleLinkClick(e, '#top', 'Top')}
          className="font-display font-black text-base sm:text-[1.18rem] lg:text-[1.3rem] tracking-[-0.045em] text-[#14101C] leading-none hover:opacity-80 transition-opacity shrink-0 whitespace-nowrap"
        >
          {BRAND.name}
        </a>

        {/* Middle: Navigation Links */}
        <ul className="hidden md:flex items-center gap-4 lg:gap-8">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href, link.label)}
                className="font-mono text-[10.5px] lg:text-xs font-bold uppercase tracking-[0.13em] lg:tracking-[0.16em] text-[#14101C] hover:underline decoration-2 underline-offset-4 transition-all whitespace-nowrap"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        {/* Right: Four Flavour Colour Dots + Mobile Menu Toggle */}
        <div className="flex items-center gap-2 sm:gap-3 lg:gap-3.5 shrink-0">
          {/* Four small flavour switcher colour dots */}
          <div
            role="group"
            aria-label="Switch flavour theme"
            className="flex items-center gap-1.5 lg:gap-2"
          >
            {FLAVOURS.map((flavour) => {
              const isActive = flavour.id === activeFlavour.id;
              return (
                <button
                  key={flavour.id}
                  type="button"
                  onClick={() => onSelectFlavour(flavour.id)}
                  aria-label={`Switch to ${flavour.name}`}
                  aria-pressed={isActive}
                  title={flavour.name}
                  className={`w-[17px] h-[17px] sm:w-[19px] sm:h-[19px] lg:w-[22px] lg:h-[22px] rounded-full border-2 border-[#14101C] cursor-pointer transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14101C] ${
                    isActive
                      ? 'scale-110 ring-2 ring-[#14101C] ring-offset-2 ring-offset-[#FFF6E0]'
                      : 'hover:scale-110'
                  }`}
                  style={{ backgroundColor: flavour.dotColor }}
                />
              );
            })}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden brutal-btn-sm rounded-full w-8 h-8 bg-[#FFF6E0] text-[#14101C] inline-flex items-center justify-center"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Dropdown Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto md:hidden mt-2.5 mx-auto max-w-[1360px] rounded-3xl bg-[#FFF6E0] brutal-pill p-3.5 flex flex-col gap-1.5"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleLinkClick(e, link.href, link.label)}
                className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-[#14101C] px-4 py-2.5 rounded-2xl hover:bg-[#14101C] hover:text-[#FFF6E0] transition-colors"
              >
                {link.label}
              </a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

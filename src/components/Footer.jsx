import React, { useEffect, useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import { motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { BRAND, FLAVOURS, NAV_LINKS } from '../config/theme';
import { useFlavour } from '../context/FlavourContext';

const EMAIL_REGEX = /^[^\s@]+@([^\s@.]+\.)+[^\s@.]{2,}$/;
const COOLDOWN_MS = 30_000;
const SENT_EMAILS_STORAGE_KEY = 'squeezi_newsletter_sent_emails';
const LAST_SENT_STORAGE_KEY = 'squeezi_newsletter_last_sent_at';

const CELEBRATION_PARTICLES = [
  { id: 'lemon-1', type: 'citrus', color: '#FFD21F', rind: '#E6A800', x: -72, y: -64, rotate: -140, size: 18, duration: 0.78 },
  { id: 'lime-1', type: 'citrus', color: '#B6FF2E', rind: '#2D8A1E', x: 68, y: -70, rotate: 155, size: 17, duration: 0.82 },
  { id: 'orange-1', type: 'citrus', color: '#FF6A2B', rind: '#C93D00', x: -24, y: -88, rotate: -95, size: 19, duration: 0.85 },
  { id: 'pink-1', type: 'citrus', color: '#FF6FA8', rind: '#B82961', x: 34, y: -82, rotate: 120, size: 16, duration: 0.8 },
  { id: 'dot-1', type: 'confetti', color: '#FFD21F', x: -86, y: -22, rotate: -60, size: 9, duration: 0.7 },
  { id: 'dot-2', type: 'confetti', color: '#FF6FA8', x: 84, y: -26, rotate: 75, size: 10, duration: 0.72 },
  { id: 'dot-3', type: 'confetti', color: '#B6FF2E', x: -48, y: -78, rotate: 45, size: 8, duration: 0.76 },
  { id: 'dot-4', type: 'confetti', color: '#FF6A2B', x: 52, y: -56, rotate: -50, size: 9, duration: 0.74 },
  { id: 'dot-5', type: 'confetti', color: '#1F45E8', x: 4, y: -96, rotate: 90, size: 8, duration: 0.84 },
  { id: 'dot-6', type: 'confetti', color: '#FFD21F', x: -62, y: -42, rotate: 110, size: 7, duration: 0.68 },
];

function readSentEmailsFromSession() {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.sessionStorage.getItem(SENT_EMAILS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function writeSentEmailsToSession(emailSet) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      SENT_EMAILS_STORAGE_KEY,
      JSON.stringify(Array.from(emailSet))
    );
  } catch {
    // Ignore sessionStorage errors (e.g. restricted browsing contexts)
  }
}

function readLastSentAtFromSession() {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.sessionStorage.getItem(LAST_SENT_STORAGE_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeLastSentAtToSession(timestamp) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(LAST_SENT_STORAGE_KEY, String(timestamp));
  } catch {
    // Ignore sessionStorage errors
  }
}

function CitrusSliceIcon({ color, rind, size }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M2 15a10 10 0 0 1 20 0Z"
        fill={rind}
        stroke="#14101C"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M4.5 14.5a7.5 7.5 0 0 1 15 0Z" fill={color} />
      <path
        d="M12 14.5V7.5M12 14.5L7.5 9.6M12 14.5L16.5 9.6"
        stroke="#FFF6E0"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function Footer({ onNavigate }) {
  const { activeFlavour, reducedMotion } = useFlavour();
  const [email, setEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [burstId, setBurstId] = useState(0);

  const sentEmailsRef = useRef(null);
  const lastSentAtRef = useRef(null);
  const burstTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
    };
  }, []);

  const triggerCelebration = () => {
    const prefersReducedMotion =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    if (prefersReducedMotion) return;

    if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
    setBurstId((prev) => prev + 1);
    burstTimerRef.current = setTimeout(() => {
      setBurstId(0);
    }, 1000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSending) return;

    // Hidden honeypot: silently stop if filled
    if (honeypot) return;

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      setFeedback({
        type: 'error',
        message: "Hmm, that doesn't look like an email.",
      });
      return;
    }

    if (sentEmailsRef.current === null) {
      sentEmailsRef.current = readSentEmailsFromSession();
    }
    if (lastSentAtRef.current === null) {
      lastSentAtRef.current = readLastSentAtFromSession();
    }

    const normalizedEmail = trimmedEmail.toLowerCase();
    if (sentEmailsRef.current.has(normalizedEmail)) {
      setFeedback({
        type: 'error',
        message: "You've already squeezed in with that email this session.",
      });
      return;
    }

    const elapsed = Date.now() - lastSentAtRef.current;
    if (lastSentAtRef.current > 0 && elapsed < COOLDOWN_MS) {
      const remainingSeconds = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
      setFeedback({
        type: 'error',
        message: `Easy there! Please wait ${remainingSeconds}s before trying again.`,
      });
      return;
    }

    setIsSending(true);
    setFeedback(null);

    try {
      await emailjs.send(
        import.meta.env.VITE_EMAILJS_SERVICE_ID,
        import.meta.env.VITE_EMAILJS_TEMPLATE_ID,
        { to_email: trimmedEmail },
        { publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY }
      );

      const now = Date.now();
      sentEmailsRef.current.add(normalizedEmail);
      writeSentEmailsToSession(sentEmailsRef.current);
      lastSentAtRef.current = now;
      writeLastSentAtToSession(now);

      setEmail('');
      setFeedback({
        type: 'success',
        message: 'Thanks for squeezing in! Check your inbox for a little note. 🍋',
      });
      triggerCelebration();

      const adminTemplateId = import.meta.env.VITE_EMAILJS_ADMIN_TEMPLATE_ID;
      if (adminTemplateId && String(adminTemplateId).trim()) {
        try {
          emailjs
            .send(
              import.meta.env.VITE_EMAILJS_SERVICE_ID,
              adminTemplateId,
              {
                subscriber_email: trimmedEmail,
                time: new Date().toLocaleString('en-IN', {
                  timeZone: 'Asia/Kolkata',
                }),
                page_url: window.location.href,
                device: /Mobi|Android|iPhone/i.test(navigator.userAgent)
                  ? 'Mobile'
                  : 'Desktop',
              },
              { publicKey: import.meta.env.VITE_EMAILJS_PUBLIC_KEY }
            )
            .catch((adminError) => {
              console.error('Failed to send admin newsletter alert:', adminError);
            });
        } catch (adminError) {
          console.error('Failed to send admin newsletter alert:', adminError);
        }
      }
    } catch (error) {
      console.error('Failed to send newsletter thank-you email:', error);
      setFeedback({
        type: 'error',
        message: 'Oops, the juice spilled. Please try again.',
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <footer className="relative z-30 w-full bg-[#FFF6E0] text-[#14101C] pt-14 sm:pt-20 lg:pt-24 pb-8 px-5 sm:px-8 lg:px-10 overflow-x-clip">
      <div className="mx-auto w-full max-w-[1360px] flex flex-col gap-10 sm:gap-14">
        {/* Top Row: Newsletter on Left, EXPLORE aligned to Right Edge (stacked on mobile) */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-10 lg:gap-12">
          {/* Newsletter Signup */}
          <div className="w-full max-w-lg flex flex-col gap-3.5">
            <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[#14101C]/65">
              COLD DROPS &amp; FRESH PRESSINGS
            </span>
            <h3 className="font-display font-black text-2xl sm:text-3xl leading-[1.08] tracking-[-0.03em] text-[#14101C]">
              Get the loud emails,
              <br />
              skip the boring ones.
            </h3>

            <form
              noValidate
              onSubmit={handleSubmit}
              className="relative flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1"
            >
              <label htmlFor="squeezi-newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="squeezi-newsletter-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (feedback) setFeedback(null);
                }}
                readOnly={isSending}
                aria-invalid={feedback?.type === 'error' ? 'true' : undefined}
                aria-describedby="squeezi-newsletter-note squeezi-newsletter-status"
                placeholder="your@inbox.com"
                className="w-full sm:flex-1 h-[50px] shrink-0 rounded-full bg-white border-[2.5px] border-[#14101C] shadow-[3px_3px_0px_#14101C] px-5 font-sans font-medium text-sm sm:text-base text-[#14101C] placeholder:text-[#14101C]/45 focus:outline-none focus:ring-2 focus:ring-[#14101C]"
              />

              {/* Hidden honeypot field */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-[9999px] top-auto h-px w-px overflow-hidden opacity-0"
              >
                <label htmlFor="squeezi-newsletter-website">Website</label>
                <input
                  id="squeezi-newsletter-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="relative shrink-0">
                <button
                  type="submit"
                  disabled={isSending}
                  className="w-full sm:w-auto brutal-btn rounded-full h-[50px] px-6 font-display font-extrabold text-xs sm:text-sm whitespace-nowrap"
                  style={{
                    backgroundColor: activeFlavour.accent,
                    color: activeFlavour.accentText,
                    opacity: isSending ? 0.78 : 1,
                    cursor: isSending ? 'not-allowed' : 'pointer',
                  }}
                >
                  {isSending ? 'Squeezing...' : 'Squeeze me in'}
                </button>

                {burstId > 0 && !reducedMotion && (
                  <span
                    key={burstId}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 z-40"
                  >
                    {CELEBRATION_PARTICLES.map((p) => (
                      <motion.span
                        key={p.id}
                        initial={{ x: 0, y: 0, scale: 0.35, opacity: 1, rotate: 0 }}
                        animate={{
                          x: p.x,
                          y: p.y,
                          scale: [0.4, 1.15, 0.85],
                          opacity: [1, 1, 0],
                          rotate: p.rotate,
                        }}
                        transition={{
                          duration: p.duration,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="absolute left-0 top-0"
                        style={{
                          marginLeft: -p.size / 2,
                          marginTop: -p.size / 2,
                        }}
                      >
                        {p.type === 'citrus' ? (
                          <CitrusSliceIcon
                            color={p.color}
                            rind={p.rind}
                            size={p.size}
                          />
                        ) : (
                          <span
                            className="block rounded-[3px] border-[1.5px] border-[#14101C]"
                            style={{
                              width: p.size,
                              height: Math.round(p.size * 0.65),
                              backgroundColor: p.color,
                            }}
                          />
                        )}
                      </motion.span>
                    ))}
                  </span>
                )}
              </div>
            </form>

            <div className="flex flex-col">
              <div
                id="squeezi-newsletter-status"
                aria-live="polite"
                aria-atomic="true"
              >
                {feedback && (
                  <p
                    className={`mb-1.5 font-sans text-sm font-semibold leading-snug ${
                      feedback.type === 'success'
                        ? 'text-[#0E6B47]'
                        : 'text-[#9E1946]'
                    }`}
                  >
                    {feedback.message}
                  </p>
                )}
              </div>

              <p
                id="squeezi-newsletter-note"
                className="font-mono text-[11px] leading-snug text-[#14101C]/60"
              >
                Demo form: you&apos;ll get one thank-you email, nothing more.
              </p>
            </div>
          </div>

          {/* Quick Links aligned to right edge on tablet/desktop */}
          <div className="flex flex-col gap-3 md:items-end md:text-right shrink-0">
            <span className="font-mono text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[#14101C]/60">
              EXPLORE
            </span>
            <ul className="flex flex-col gap-2 font-display font-bold text-base">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate?.(link.href, link.label);
                    }}
                    className="hover:underline decoration-2 underline-offset-4"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Four-flavour colour stripe */}
        <div className="grid grid-cols-4 h-3 rounded-full overflow-hidden border-2 border-[#14101C]">
          {FLAVOURS.map((f) => (
            <div key={f.id} style={{ backgroundColor: f.bg }} />
          ))}
        </div>

        {/* Giant Edge-to-Edge SQUEEZI Wordmark */}
        <div className="w-full overflow-hidden pt-1">
          <p
            aria-label={BRAND.name}
            className="font-display font-black uppercase text-center text-[#14101C] leading-[0.84] tracking-[-0.055em] select-none whitespace-nowrap"
            style={{ fontSize: 'clamp(3rem, 14.8vw, 14.2rem)' }}
          >
            {BRAND.name}
          </p>
        </div>

        {/* Small Print & Back to Top */}
        <div className="pt-4 border-t-2 border-[#14101C]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.14em] text-[#14101C]/70">
            <span>© 2026 SQUEEZI DRINKS</span>
            <span>·</span>
            <span>FRESH-PRESSED, SQUEEZED LOUD</span>
            <span className="hidden sm:inline">·</span>
            <a href="#top" onClick={(e) => { e.preventDefault(); onNavigate?.('#top'); }} className="hover:underline">
              PRIVACY
            </a>
            <span>·</span>
            <a href="#top" onClick={(e) => { e.preventDefault(); onNavigate?.('#top'); }} className="hover:underline">
              TERMS
            </a>
          </div>

          <button
            type="button"
            onClick={() => onNavigate?.('#top', 'Top')}
            className="brutal-btn-sm self-start sm:self-auto rounded-full bg-[#FFD21F] text-[#14101C] px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] inline-flex items-center gap-1.5"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5 stroke-[2.8]" />
          </button>
        </div>
      </div>
    </footer>
  );
}

"use client";

import { useEffect, useState } from "react";

const URL = "https://buymeacoffee.com/ykapf";
const KEY = "support-toast-until";
const DAY = 24 * 60 * 60 * 1000;
/** How long someone is on the page before the note slides in. */
const DELAY_MS = 20_000;

/** Storage can be blocked (private mode), in which case the note just shows once per page load. */
function snoozed() {
  try {
    return Date.now() < Number(localStorage.getItem(KEY) ?? 0);
  } catch {
    return false;
  }
}
function snooze(days: number) {
  try {
    localStorage.setItem(KEY, String(Date.now() + days * DAY));
  } catch {}
}

function Cup({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 10h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" />
      <path d="M17 11.5h1.25a2.75 2.75 0 0 1 0 5.5H16.6" />
      <path d="M8 3.5v3M12.5 3.5v3" />
    </svg>
  );
}

/** Small corner note asking for support. Closing it keeps it away for a month. */
export default function SupportToast() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (snoozed()) return;
    // The countdown only starts once the intro has handed over to the page.
    let left = DELAY_MS / 1000;
    const timer = window.setInterval(() => {
      if (!document.documentElement.classList.contains("intro-ui") || --left > 0) return;
      window.clearInterval(timer);
      snooze(1);
      setOpen(true);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const close = (days: number) => {
    snooze(days);
    setOpen(false);
  };

  return (
    <aside
      aria-label="Support"
      className={`fixed inset-x-4 top-4 z-[58] md:inset-x-auto md:bottom-6 md:left-6 md:top-auto md:w-[21rem] flex items-start gap-4 border border-[#f5f0e6]/40 bg-black p-4 pr-10 text-[#f5f0e6] transition-all duration-500 ease-out motion-reduce:transition-none ${
        open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-4 md:translate-y-4 opacity-0"
      }`}
    >
      <Cup className="mt-0.5 h-7 w-7 shrink-0" />
      <div>
        <p className="text-sm uppercase tracking-[0.15em]">Support my projects</p>
        <p className="mt-1.5 text-sm font-light leading-snug text-[#f5f0e6]/70">Help keep them all free and still growing.</p>
        <a
          href={URL}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => close(180)}
          className="custom-cursor-clickable mt-3 inline-block border border-[#f5f0e6] px-3 py-2 text-xs uppercase tracking-[0.15em] transition-colors duration-200 hover:bg-[#f5f0e6] hover:text-black focus-visible:bg-[#f5f0e6] focus-visible:text-black focus-visible:outline-none"
        >
          Buy me a coffee ↗
        </a>
      </div>
      <button
        type="button"
        aria-label="Close"
        onClick={() => close(30)}
        className="custom-cursor-clickable absolute right-0 top-0 p-3 text-[#f5f0e6]/50 transition-colors duration-150 hover:text-[#f5f0e6] focus-visible:text-[#f5f0e6] focus-visible:outline-none"
      >
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
          <path d="M3 3l10 10M13 3L3 13" />
        </svg>
      </button>
    </aside>
  );
}

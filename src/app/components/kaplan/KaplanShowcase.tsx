"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const SITE_URL = "https://www.kaplanconstruction.co.uk";

const PAGES = [
  { href: `${SITE_URL}/services`, title: "Services" },
  { href: `${SITE_URL}/our-process`, title: "Process" },
  { href: `${SITE_URL}/our-story`, title: "Our story" },
  { href: `${SITE_URL}/gallery`, title: "Gallery" },
  { href: `${SITE_URL}/faq`, title: "FAQ" },
  { href: `${SITE_URL}/contact-us`, title: "Contact" },
];

const LAUNCH_MS = 700;

const buttonClass =
  "custom-cursor-clickable inline-flex items-center justify-center border border-[#f5f0e6] px-5 py-3 text-sm uppercase tracking-[0.15em] text-[#f5f0e6] transition-colors duration-200 hover:bg-[#f5f0e6] hover:text-black focus-visible:bg-[#f5f0e6] focus-visible:text-black focus-visible:outline-none";

/** Introduces the Kaplan Construction website, which Yusuf built the front end for. */
export default function KaplanShowcase({ id = "kaplan-construction" }: { id?: string }) {
  const [launching, setLaunching] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // The link opens the new tab itself; this only plays the grow/blur on the preview left behind.
  const launch = () => {
    setLaunching(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setLaunching(false), LAUNCH_MS);
  };

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="relative z-10 w-full bg-black text-[#f5f0e6]">
      <div className="grid gap-12 border-t border-[#f5f0e6]/20 px-6 py-24 md:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:px-24">
        <div className="min-w-0 [container-type:inline-size] lg:sticky lg:top-24 lg:self-start">
          <p className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">Project — Client website</p>
          {/* "Construction" is 8.5em wide in this font, so 11.5cqw keeps it on one line in any column width. */}
          <h2 id={`${id}-title`} className="headlineFont mt-4 text-[clamp(2rem,11.5cqw,4.5rem)] leading-[0.95]">
            Kaplan Construction
          </h2>
          <p className="mt-8 max-w-[38rem] text-lg font-light leading-relaxed text-[#f5f0e6]/80">
            Front end for a London construction and renovation company.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={SITE_URL} target="_blank" rel="noopener" className={buttonClass}>
              Visit kaplanconstruction.co.uk ↗
            </a>
          </div>
        </div>

        <div className="min-w-0">
          <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-[#f5f0e6]/20 pb-4">
            <h3 className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">The live site</h3>
            <p className="text-xs uppercase tracking-[0.2em] text-[#f5f0e6]/40">Front end only</p>
          </div>

          <a
            href={SITE_URL}
            target="_blank"
            rel="noopener"
            onClick={launch}
            aria-label="Kaplan Construction — open the live website in a new tab"
            className="custom-cursor-clickable group relative block overflow-hidden focus-visible:outline-none"
          >
            <Image
              src="/projects/kaplan-hero.webp"
              alt="The Kaplan Construction homepage hero: luxury construction and renovation company in London"
              width={1440}
              height={900}
              sizes="(min-width: 1024px) 58vw, 100vw"
              className={`block h-auto w-full origin-center transition-[transform,filter] ease-out motion-reduce:transition-none ${
                launching
                  ? "scale-[1.08] blur-md duration-300"
                  : "duration-300 group-hover:scale-[1.03] group-hover:blur-md group-focus-visible:scale-[1.03] group-focus-visible:blur-md"
              }`}
            />
            <span
              aria-hidden
              className={`pointer-events-none absolute inset-0 flex items-center justify-center text-sm uppercase tracking-[0.2em] text-[#f5f0e6] [text-shadow:0_1px_8px_rgba(0,0,0,0.6)] transition-opacity ease-out motion-reduce:transition-none ${
                launching ? "opacity-100 duration-300" : "opacity-0 duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
              }`}
            >
              {launching ? "Opening ↗" : "Visit the site ↗"}
            </span>
          </a>

          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs uppercase tracking-[0.2em] text-[#f5f0e6]/60" aria-label="More pages on the Kaplan Construction site">
            {PAGES.map(({ href, title }) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener"
                  className="custom-cursor-clickable underline-offset-4 transition-colors duration-150 hover:text-white hover:underline focus-visible:text-white focus-visible:underline focus-visible:outline-none"
                >
                  {title} ↗
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

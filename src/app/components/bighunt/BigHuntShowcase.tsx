"use client";

import { useEffect, useRef, useState } from "react";
import RepoStats from "../RepoStats";

const REPO_SLUG = "ykapf/The-Big-Hunt-2";
const REPO_URL = `https://github.com/${REPO_SLUG}`;
const LIVE_URL = "https://the-big-hunt-2.vercel.app";

/** The game is built for a desktop screen, so it renders at this size and is scaled down to fit the frame. */
const GAME_W = 1280;
const GAME_H = 800;
/** Below this frame width, scaling would make it too small to read, so it fills the frame at its real size. */
const SCALE_FROM = 560;

const linkClass =
  "custom-cursor-clickable inline-flex items-center gap-2 border border-[#f5f0e6] px-5 py-3 uppercase tracking-[0.15em] text-[#f5f0e6] transition-colors duration-200 hover:bg-[#f5f0e6] hover:text-black focus-visible:bg-[#f5f0e6] focus-visible:text-black focus-visible:outline-none";

/** Shows off The Big Hunt 2 with the live game embedded and playable. */
export default function BigHuntShowcase({ id = "big-hunt-2" }: { id?: string }) {
  // Bumping the key reloads the game back to its start screen.
  const [run, setRun] = useState(0);
  const screenRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = screenRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scaled = width >= SCALE_FROM;
  const scale = scaled ? width / GAME_W : 1;

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="relative z-10 w-full bg-black text-[#f5f0e6]">
      <div className="grid gap-12 px-6 py-24 md:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:px-24">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">Project / Game</p>
          <h2 id={`${id}-title`} className="headlineFont mt-4 text-6xl leading-[0.95] md:text-7xl">
            The Big Hunt 2
          </h2>
          <div className="mt-8 max-w-[38rem] text-lg font-light leading-relaxed text-[#f5f0e6]/80">
            <p>An online scavenger hunt for my friends. Two teams race through password-locked stages, solving a clue to unlock each one.</p>
          </div>
          <ul className="mt-8 flex flex-wrap gap-2 text-xs uppercase tracking-[0.2em] text-[#f5f0e6]/60" aria-label="Built with">
            {["Next.js", "React", "TypeScript", "Tailwind CSS"].map((t) => (
              <li key={t} className="border border-[#f5f0e6]/25 px-3 py-1">
                {t}
              </li>
            ))}
          </ul>
          <RepoStats slug={REPO_SLUG} />
          <div className="mt-10 flex flex-wrap gap-4 text-sm">
            <a className={linkClass} href={REPO_URL} target="_blank" rel="noopener noreferrer">
              View on GitHub ↗
            </a>
            <a className={linkClass} href={LIVE_URL} target="_blank" rel="noopener noreferrer">
              Play full screen ↗
            </a>
          </div>
        </div>

        <div>
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-[#f5f0e6]/20 pb-4">
            <h3 className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">Play it here</h3>
            <button
              type="button"
              onClick={() => setRun((n) => n + 1)}
              className="custom-cursor-clickable h-8 border border-[#f5f0e6]/25 px-3 text-[10px] uppercase tracking-[0.2em] text-[#f5f0e6]/70 transition-colors duration-200 hover:bg-[#f5f0e6]/10 hover:text-[#f5f0e6]"
            >
              Restart
            </button>
          </div>
          <div className="overflow-hidden bg-black">
            <div ref={screenRef} className="relative overflow-hidden" style={{ height: scaled ? GAME_H * scale : "70svh" }}>
              <iframe
                key={run}
                src={LIVE_URL}
                title="The Big Hunt 2"
                loading="lazy"
                className="absolute left-0 top-0 block origin-top-left border-0 bg-black"
                style={scaled ? { width: GAME_W, height: GAME_H, transform: `scale(${scale})` } : { width: "100%", height: "100%" }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

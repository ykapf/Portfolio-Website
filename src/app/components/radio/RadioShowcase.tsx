"use client";

import { useEffect, useState } from "react";
import { currentStationId, onStationChange, onStationExpired, requestStation } from "./radioBus";
import { STATIONS } from "./stations";

const REPO_URL = "https://github.com/ykapf/GTAV-Radio";
const LIVE_URL = "https://gtav-radio.vercel.app/";

const REPO_SLUG = "ykapf/GTAV-Radio";
const STATS_REFRESH_MS = 5 * 60 * 1000;

type RepoStats = { stars: number; watchers: number; forks: number };

// Icon paths are GitHub's Octicons (16px set), so the row reads like a repo header.
const STAT_LINKS: { key: keyof RepoStats; one: string; many: string; href: string; icon: string }[] = [
  {
    key: "stars",
    one: "star",
    many: "stars",
    href: `${REPO_URL}/stargazers`,
    icon: "M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Zm0 2.445L6.615 5.5a.75.75 0 0 1-.564.41l-3.097.45 2.24 2.184a.75.75 0 0 1 .216.664l-.528 3.084 2.769-1.456a.75.75 0 0 1 .698 0l2.77 1.456-.53-3.084a.75.75 0 0 1 .216-.664l2.24-2.183-3.096-.45a.75.75 0 0 1-.564-.41L8 2.694Z",
  },
  {
    key: "watchers",
    one: "watching",
    many: "watching",
    href: `${REPO_URL}/watchers`,
    icon: "M8 2c1.981 0 3.671.992 4.933 2.078 1.27 1.091 2.187 2.345 2.637 3.023a1.62 1.62 0 0 1 0 1.798c-.45.678-1.367 1.932-2.637 3.023C11.67 13.008 9.981 14 8 14c-1.981 0-3.671-.992-4.933-2.078C1.797 10.83.88 9.576.43 8.898a1.62 1.62 0 0 1 0-1.798c.45-.677 1.367-1.931 2.637-3.022C4.33 2.992 6.019 2 8 2ZM1.679 7.932a.12.12 0 0 0 0 .136c.411.622 1.241 1.75 2.366 2.717C5.176 11.758 6.527 12.5 8 12.5c1.473 0 2.825-.742 3.955-1.715 1.124-.967 1.954-2.096 2.366-2.717a.12.12 0 0 0 0-.136c-.412-.621-1.242-1.75-2.366-2.717C10.824 4.242 9.473 3.5 8 3.5c-1.473 0-2.825.742-3.955 1.715-1.124.967-1.954 2.096-2.366 2.717ZM8 10a2 2 0 1 1-.001-3.999A2 2 0 0 1 8 10Z",
  },
  {
    key: "forks",
    one: "fork",
    many: "forks",
    href: `${REPO_URL}/forks`,
    icon: "M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z",
  },
];

/** Polls the cached repo-stats route while the tab is visible. */
function useRepoStats() {
  const [stats, setStats] = useState<RepoStats | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const res = await fetch(`/api/repo-stats?repo=${encodeURIComponent(REPO_SLUG)}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as RepoStats;
        if (alive) setStats({ stars: data.stars, watchers: data.watchers, forks: data.forks });
      } catch {
        // Keep the last good numbers (or "--") if GitHub can't be reached.
      }
    };
    load();
    const timer = window.setInterval(load, STATS_REFRESH_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  return stats;
}

const linkClass =
  "custom-cursor-clickable inline-flex items-center gap-2 border border-[#f5f0e6] px-5 py-3 uppercase tracking-[0.15em] text-[#f5f0e6] transition-colors duration-200 hover:bg-[#f5f0e6] hover:text-black focus-visible:bg-[#f5f0e6] focus-visible:text-black focus-visible:outline-none";

/** Introduces the GTA V Radio project and lets you retune the floating radio inline. */
export default function RadioShowcase({ id = "gta-radio" }: { id?: string }) {
  const [onAir, setOnAir] = useState<string | null>(null);
  const [expired, setExpired] = useState<string[]>([]);
  const stats = useRepoStats();

  useEffect(() => {
    setOnAir(currentStationId());
    const offChange = onStationChange(setOnAir);
    const offExpired = onStationExpired((id) => setExpired((list) => (list.includes(id) ? list : [...list, id])));
    return () => {
      offChange();
      offExpired();
    };
  }, []);

  const pick = (id: string) => {
    setExpired((list) => list.filter((x) => x !== id));
    requestStation(id);
  };

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="relative z-10 w-full scroll-mt-0 bg-black text-[#f5f0e6]">
      <div className="grid gap-12 px-6 py-24 md:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:px-24">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">Project — GTA V Radio</p>
          <h2 id={`${id}-title`} className="headlineFont mt-4 text-6xl leading-[0.95] md:text-7xl">
            GTA V Radio
          </h2>
          <div className="mt-8 max-w-[38rem] space-y-4 text-lg font-light leading-relaxed text-[#f5f0e6]/80">
            <p>
              A web app that recreates the radio wheel from GTA V, so you can listen to the game&apos;s stations in the browser. Every
              station streams from YouTube, with the station details and what&apos;s playing on screen.
            </p>
            <p>
              On the original site, stations loop and start at a random point so it feels like real radio instead of starting every song from
              the top.
            </p>
            <p>
              Try it here: pick a station below and the radio in the corner switches to it. Non-Stop-Pop stays synced, so everyone hears the same
              song at the same moment.
            </p>
          </div>
          <ul className="mt-8 flex flex-wrap gap-2 text-xs uppercase tracking-[0.2em] text-[#f5f0e6]/60" aria-label="Built with">
            {["Next.js", "React", "TypeScript", "Tailwind CSS", "YouTube API"].map((t) => (
              <li key={t} className="border border-[#f5f0e6]/25 px-3 py-1">
                {t}
              </li>
            ))}
          </ul>
          <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#f5f0e6]/60" aria-label="GitHub stats">
            {STAT_LINKS.map(({ key, one, many, href, icon }) => {
              const n = stats ? stats[key] : null;
              return (
                <li key={key}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="custom-cursor-clickable inline-flex items-center gap-1 transition-colors duration-150 hover:text-white focus-visible:text-white focus-visible:outline-none"
                  >
                    <svg aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="currentColor">
                      <path d={icon} />
                    </svg>
                    <span className="font-semibold tabular-nums text-[#f5f0e6]">{n === null ? "--" : n.toLocaleString("en-GB")}</span>
                    {n === 1 ? one : many}
                  </a>
                </li>
              );
            })}
          </ul>
          <div className="mt-10 flex flex-wrap gap-4 text-sm">
            <a className={linkClass} href={REPO_URL} target="_blank" rel="noopener noreferrer">
              View on GitHub ↗
            </a>
            <a className={linkClass} href={LIVE_URL} target="_blank" rel="noopener noreferrer">
              Original site ↗
            </a>
          </div>
        </div>

        <div>
          <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-[#f5f0e6]/20 pb-4">
            <h3 className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">Stations</h3>
            <p className="text-xs uppercase tracking-[0.2em] text-[#f5f0e6]/40">{STATIONS.length - 1} stations</p>
          </div>
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {STATIONS.map((s) => {
              const active = onAir === s.id;
              const dead = expired.includes(s.id);
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => pick(s.id)}
                    aria-pressed={active}
                    className={`custom-cursor-clickable group flex h-[4.5rem] w-full items-center gap-3 overflow-hidden border px-3 py-2 text-left transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f5f0e6] ${
                      active ? "border-[#f5f0e6] bg-[#f5f0e6] text-black" : "border-[#f5f0e6]/25 hover:border-[#f5f0e6] hover:bg-[#f5f0e6]/10"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.icon} alt="" width={40} height={40} className="h-10 w-10 shrink-0 object-contain" loading="lazy" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium uppercase leading-tight">{s.name}</span>
                      <span className={`block truncate text-xs font-light leading-tight ${active ? "text-black/70" : "text-[#f5f0e6]/60"}`}>{s.host}</span>
                      <span
                        role={dead ? "alert" : undefined}
                        className={`mt-1 block h-3 truncate text-[9px] font-medium uppercase leading-3 tracking-[0.3em] ${
                          dead ? "text-[#ff4d4d]" : ""
                        }`}
                      >
                        {dead ? "Radio link expired" : active ? (s.kind === "off" ? "● Off" : "● On air") : ""}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}

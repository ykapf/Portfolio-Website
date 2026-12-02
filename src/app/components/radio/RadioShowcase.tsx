"use client";

import { type CSSProperties, useEffect, useState } from "react";
import {
  type NowPlaying,
  currentAds,
  currentNowPlaying,
  currentStationId,
  onAdsChange,
  onNowPlaying,
  onStationChange,
  onStationExpired,
  requestStation,
  setAds,
} from "./radioBus";
import { STATIONS, stationById } from "./stations";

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

/** Wheel size, and icons sized so neighbours sit close round the rim without crowding the centre. */
const WHEEL_STYLE = {
  "--wheel": "min(calc(100vw - 3rem), 560px)",
  "--icon": `min(calc(var(--wheel) * 2.985 / (${STATIONS.length} + 2.985)), calc(var(--wheel) * 0.17))`,
  width: "var(--wheel)",
  height: "var(--wheel)",
} as CSSProperties;

/** Places each station round the wheel, starting at the bottom like the game's radio wheel. */
function stationStyle(index: number): CSSProperties {
  const angle = ((90 + (360 / STATIONS.length) * index) % 360) * (Math.PI / 180);
  const cos = Math.cos(angle).toFixed(4);
  const sin = Math.sin(angle).toFixed(4);
  return {
    left: `calc(50% + (var(--wheel) - var(--icon)) / 2 * ${cos})`,
    top: `calc(50% + (var(--wheel) - var(--icon)) / 2 * ${sin})`,
    width: "var(--icon)",
    height: "var(--icon)",
  };
}

const segmentClass = (active: boolean) =>
  `custom-cursor-clickable h-8 px-3 text-[10px] uppercase tracking-[0.2em] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-current ${
    active ? "bg-[#f5f0e6] text-black" : "text-[#f5f0e6]/70 hover:bg-[#f5f0e6]/10 hover:text-[#f5f0e6]"
  }`;

const linkClass =
  "custom-cursor-clickable inline-flex items-center gap-2 border border-[#f5f0e6] px-5 py-3 uppercase tracking-[0.15em] text-[#f5f0e6] transition-colors duration-200 hover:bg-[#f5f0e6] hover:text-black focus-visible:bg-[#f5f0e6] focus-visible:text-black focus-visible:outline-none";

/** Introduces the GTA V Radio project and lets you retune the floating radio inline. */
export default function RadioShowcase({ id = "gta-radio" }: { id?: string }) {
  const [onAir, setOnAir] = useState<string | null>(null);
  const [expired, setExpired] = useState<string[]>([]);
  const [now, setNow] = useState<NowPlaying | null>(null);
  const [adsOn, setAdsOn] = useState(true);
  const stats = useRepoStats();

  useEffect(() => {
    setOnAir(currentStationId());
    setNow(currentNowPlaying());
    setAdsOn(currentAds());
    const offAds = onAdsChange(setAdsOn);
    const offNow = onNowPlaying(setNow);
    const offChange = onStationChange(setOnAir);
    const offExpired = onStationExpired((id) => setExpired((list) => (list.includes(id) ? list : [...list, id])));
    return () => {
      offAds();
      offNow();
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
          <div className="mt-8 max-w-[38rem] text-lg font-light leading-relaxed text-[#f5f0e6]/80">
            <p>GTA radio in your browser, synced so everyone hears the same song. Pick a station on the wheel.</p>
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
          <div className="mb-6 flex items-center justify-between gap-4 border-b border-[#f5f0e6]/20 pb-4">
            <h3 className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">Stations</h3>
            <div role="group" aria-label="Ad breaks" className="flex shrink-0 items-center border border-[#f5f0e6]/25">
              <span aria-hidden="true" className="px-3 text-[10px] uppercase tracking-[0.3em] text-[#f5f0e6]/50">
                Ad breaks
              </span>
              <button type="button" aria-pressed={adsOn} onClick={() => setAds(true)} className={`border-l border-[#f5f0e6]/25 ${segmentClass(adsOn)}`}>
                On
              </button>
              <button type="button" aria-pressed={!adsOn} onClick={() => setAds(false)} className={`border-l border-[#f5f0e6]/25 ${segmentClass(!adsOn)}`}>
                Off
              </button>
            </div>
          </div>
          <div className="flex justify-center">
            <div className="relative" style={WHEEL_STYLE}>
              {STATIONS.map((s, index) => {
                const active = onAir === s.id;
                const dead = expired.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => pick(s.id)}
                    aria-pressed={active}
                    aria-label={`${s.name}, ${s.host}${dead ? " (radio link expired)" : ""}`}
                    title={s.name}
                    className={`custom-cursor-clickable absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 p-0.5 transition-[border-color,opacity] duration-200 focus-visible:border-[#f5f0e6] focus-visible:opacity-100 focus-visible:outline-none motion-reduce:transition-none ${
                      dead
                        ? "border-[#ff4d4d] opacity-40 hover:opacity-70"
                        : active
                          ? "border-[#f5f0e6] opacity-100"
                          : "border-transparent opacity-60 hover:border-[#f5f0e6]/60 hover:opacity-100"
                    }`}
                    style={stationStyle(index)}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.icon} alt="" className={`h-full w-full ${s.tile ? "rounded-full object-cover" : "object-contain"}`} loading="lazy" />
                  </button>
                );
              })}

              <div className="pointer-events-none absolute left-1/2 top-1/2 flex w-[56%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center">
                {(() => {
                  const st = stationById(onAir ?? "");
                  const dead = onAir ? expired.includes(onAir) : false;
                  return (
                    <>
                      <p className="text-[10px] uppercase tracking-[0.3em] text-[#f5f0e6]/50 md:text-xs">{onAir ? now?.label ?? "Now playing" : "Tune in"}</p>
                      <p className="headlineFont mt-2 line-clamp-3 text-xl leading-[0.95] md:mt-3 md:text-3xl">{onAir ? st.name : "Pick a station"}</p>
                      <p className="mt-2 line-clamp-1 text-[10px] font-light uppercase tracking-[0.15em] text-[#f5f0e6]/70 md:text-xs">{onAir ? st.host : ""}</p>
                      {now?.track && onAir && (
                        <p className="mt-2 line-clamp-2 max-w-full text-xs font-medium uppercase tracking-[0.12em] md:mt-3 md:text-sm">{now.track}</p>
                      )}
                      {dead && (
                        <p role="alert" className="mt-2 text-[9px] font-medium uppercase tracking-[0.3em] text-[#ff4d4d]">
                          Radio link expired
                        </p>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

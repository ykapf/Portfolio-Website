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
import RepoStats from "../RepoStats";
import { STATIONS, stationById } from "./stations";

const REPO_URL = "https://github.com/ykapf/GTAV-Radio";
const LIVE_URL = "https://www.gtafm.com/";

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

/** Introduces the GTA Radio project and lets you retune the floating radio inline. */
export default function RadioShowcase({ id = "gta-radio" }: { id?: string }) {
  const [onAir, setOnAir] = useState<string | null>(null);
  const [expired, setExpired] = useState<string[]>([]);
  const [now, setNow] = useState<NowPlaying | null>(null);
  const [adsOn, setAdsOn] = useState(true);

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
          <p className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">Project — GTA Radio</p>
          <h2 id={`${id}-title`} className="headlineFont mt-4 text-6xl leading-[0.95] md:text-7xl">
            GTA Radio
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
          <RepoStats slug="ykapf/GTAV-Radio" />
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

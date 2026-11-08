"use client";

import { type KeyboardEvent as ReactKeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Item, STATION, Slot, nextSlot, radioNow, slotAt, syncRadioClock } from "./nonStopPop";
import {
  BOX,
  EQ_BARS,
  MARQUEE_GAP,
  RADIO_H,
  RADIO_W,
  VOL,
  VOL_TRACK,
  drawPixelRadio,
  drawPixelVolume,
  eqLevels,
  marqueeOffset,
  pixelateIcon,
  type RadioSkin,
} from "./pixelRadio";

import { announceExpired, announceStation, onStationRequest } from "./radioBus";
import { DEFAULT_STATION_ID, type Station, stationById } from "./stations";
import { loadYouTubeApi } from "./youtubeApi";

export interface PixelSection {
  id: string;
  skin: RadioSkin;
}

const CREAM = "#f5f0e6";
const DRIFT_LIMIT_S = 2.5;
const BOUNDARY_CHECK_MS = 1000;
const BOUNDARY_GRACE_S = 0.75;
const DRIFT_CHECK_MS = 10_000;
const PIXEL_FPS = 15;
const MAX_SKIPS = 5;
const STATION_LABEL = STATION.name.toUpperCase();
const AD_BREAK_LABEL = "AD BREAK";
const DEFAULT_VOLUME = 50;
const VOLUME_STEP = 5;
const VOLUME_CLOSE_MS = 1200;
/** Smooth volume panel and track widths in native px, centred inside the shared `VOL` box. */
const SMOOTH_VOL_W = 12;
const SMOOTH_TRACK_W = 4;
/** Touch devices leave loudness to the phone's own volume buttons. */
const FINE_POINTER_QUERY = "(pointer: fine)";

/** CSS px per native radio pixel; shared by both skins so everything lines up. */
/** Gap kept between the radio's bottom edge and the footer's top border once it parks. */
const RADIO_STOP_GAP = 24;

function pixelSizeFor(width: number) {
  return width >= 1024 ? 3 : 2;
}

const box = (b: { x: number; y: number; w: number; h: number }, p: number) => ({
  left: b.x * p,
  top: b.y * p,
  width: b.w * p,
  height: b.h * p,
});

interface Current {
  item: Item;
  startMs: number;
}

/** The pixel font has no accents or double quotes. */
const pixelSafe = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/"/g, "'");

/** Marquee title and sub-line for whatever is on air. */
function readout(st: Station, item: Item | null) {
  if (st.kind === "pop" && item?.ad) return { title: item.title, sub: `Ad break · ${STATION.name}` };
  if (st.kind === "pop") return { title: item ? item.title : "", sub: `${STATION.name} ${STATION.frequency}` };
  if (st.kind === "off") return { title: "Radio off", sub: "Pick a station" };
  return { title: st.name, sub: st.host };
}

/** Long mixes have no published schedule, so everyone joins at the same point of a clock-derived loop. */
const loopOffset = (duration: number) => (duration > 0 ? (radioNow() / 1000) % duration : 0);

/**
 * Sticky "now playing" radio locked to the shared Non-Stop-Pop schedule. Over a
 * pixel section it renders as pixel art in that section's skin; elsewhere the
 * same widget is smooth, and the section's edge wipes between the two as you scroll.
 */
export default function FloatingRadio({ sections }: { sections: PixelSection[] }) {
  const [mounted, setMounted] = useState(false);
  const [p, setP] = useState(3);
  const [item, setItem] = useState<Item | null>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [muteHover, setMuteHover] = useState(false);
  const [finePointer, setFinePointer] = useState(false);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const [volOpen, setVolOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [skin, setSkin] = useState<RadioSkin>("neon");
  const [stationId, setStationId] = useState(DEFAULT_STATION_ID);
  const station = stationById(stationId);
  const stationRef = useRef<Station>(station);
  /** Set when a long mix is loaded; the first PLAYING event seeks it onto the shared loop. */
  const pendingLoopSync = useRef(false);
  /** What to fall back to when a picked station's stream turns out to be dead. */
  const prevStationRef = useRef<string>(station.id);
  const iconsRef = useRef(new Map<string, HTMLCanvasElement | null>());

  const hostRef = useRef<HTMLDivElement>(null);
  const volRef = useRef<HTMLDivElement>(null);
  const volPixelRef = useRef<HTMLDivElement>(null);
  const volSmoothRef = useRef<HTMLDivElement>(null);
  const volCanvasRef = useRef<HTMLCanvasElement>(null);
  const volCloseTimer = useRef(0);
  const widgetRef = useRef<HTMLDivElement>(null);
  const pixelRef = useRef<HTMLDivElement>(null);
  const smoothRef = useRef<HTMLDivElement>(null);
  const seamRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const marqueeRef = useRef<HTMLDivElement>(null);
  const eqRefs = useRef<(HTMLDivElement | null)[]>([]);

  const playerRef = useRef<any>(null);
  const readyRef = useRef(false);
  const currentRef = useRef<Current | null>(null);
  const skipsRef = useRef(0);
  const iconRef = useRef<HTMLCanvasElement | null>(null);
  const live = useRef({ muted, playing, muteHover, p, volume, finePointer });
  live.current = { muted, playing, muteHover, p, volume, finePointer };

  useEffect(() => {
    setMounted(true);
    const resize = () => setP(pixelSizeFor(window.innerWidth));
    resize();
    window.addEventListener("resize", resize);
    const fine = window.matchMedia(FINE_POINTER_QUERY);
    const updateFine = () => setFinePointer(fine.matches);
    updateFine();
    fine.addEventListener("change", updateFine);
    return () => {
      window.removeEventListener("resize", resize);
      fine.removeEventListener("change", updateFine);
    };
  }, []);

  /** Desktop listens at the slider's level; touch devices play at full and defer to the hardware buttons. */
  const applyVolume = useCallback(() => {
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    const { finePointer: fine, volume: v } = live.current;
    player.setVolume(fine ? v : 100);
  }, []);

  useEffect(() => {
    if (!muted) applyVolume();
  }, [volume, finePointer, muted, applyVolume]);

  const openVolume = () => {
    window.clearTimeout(volCloseTimer.current);
    if (live.current.finePointer && !live.current.muted) setVolOpen(true);
  };
  const scheduleVolumeClose = () => {
    window.clearTimeout(volCloseTimer.current);
    volCloseTimer.current = window.setTimeout(() => setVolOpen(false), VOLUME_CLOSE_MS);
  };

  useEffect(() => {
    if (!volOpen) return;
    const outside = (e: PointerEvent) => {
      if (!widgetRef.current?.contains(e.target as Node)) setVolOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [volOpen]);

  useEffect(() => () => window.clearTimeout(volCloseTimer.current), []);

  useEffect(() => {
    const ctx = volCanvasRef.current?.getContext("2d");
    if (ctx) drawPixelVolume(ctx, volume, dragging, skin);
  }, [volume, dragging, volOpen, skin]);

  const volumeFromPointer = (clientY: number) => {
    const el = volRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + VOL_TRACK.y * p;
    const frac = 1 - (clientY - top) / (VOL_TRACK.h * p);
    setVolume(Math.round(Math.max(0, Math.min(1, frac)) * 100));
  };

  const onVolumeKey = (e: ReactKeyboardEvent) => {
    const delta: Record<string, number> = { ArrowUp: VOLUME_STEP, ArrowRight: VOLUME_STEP, ArrowDown: -VOLUME_STEP, ArrowLeft: -VOLUME_STEP };
    if (e.key in delta) setVolume((v) => Math.max(0, Math.min(100, v + delta[e.key])));
    else if (e.key === "Home") setVolume(0);
    else if (e.key === "End") setVolume(100);
    else if (e.key === "Escape") setVolOpen(false);
    else return;
    e.preventDefault();
  };

  const play = useCallback((slot: Slot) => {
    if (stationRef.current.kind !== "pop") return;
    currentRef.current = { item: slot.item, startMs: slot.startMs };
    setItem(slot.item);
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    const { videoId, start, duration, ad } = slot.item;
    player.loadVideoById({ videoId, startSeconds: start + Math.max(0, slot.offset), endSeconds: ad ? start + duration : undefined });
    if (live.current.muted) player.mute();
  }, []);

  /** Re-seeks if this device has wandered from the broadcast clock. */
  const checkDrift = useCallback(() => {
    const player = playerRef.current;
    const cur = currentRef.current;
    if (!player || !readyRef.current || !cur || stationRef.current.kind !== "pop") return;
    const expected = (radioNow() - cur.startMs) / 1000;
    if (expected >= cur.item.duration) {
      play(slotAt(radioNow()));
      return;
    }
    const actual = (player.getCurrentTime?.() ?? 0) - cur.item.start;
    if (Math.abs(actual - expected) > DRIFT_LIMIT_S) player.seekTo(Math.max(0, expected), true);
  }, [play]);

  useEffect(() => {
    let cancelled = false;
    const host = document.createElement("div");
    hostRef.current?.appendChild(host);
    const initial = slotAt(Date.now());
    currentRef.current = { item: initial.item, startMs: initial.startMs };
    setItem(initial.item);

    Promise.all([loadYouTubeApi(), syncRadioClock()]).then(([YT]) => {
      if (cancelled) return;
      const slot = slotAt(radioNow());
      currentRef.current = { item: slot.item, startMs: slot.startMs };
      setItem(slot.item);
      const first = slot.item;
      playerRef.current = new YT.Player(host, {
        width: 1,
        height: 1,
        videoId: first.videoId,
        playerVars: {
          autoplay: 1,
          mute: 1,
          playsinline: 1,
          controls: 0,
          disablekb: 1,
          rel: 0,
          start: Math.floor(first.start + slot.offset),
          ...(first.ad ? { end: first.start + first.duration } : {}),
        },
        events: {
          onReady: (e: any) => {
            readyRef.current = true;
            if (live.current.muted) e.target.mute();
            else {
              e.target.unMute();
              applyVolume();
            }
            if (stationRef.current.kind !== "pop") tuneRef.current(stationRef.current.id, false);
            else e.target.playVideo();
          },
          onStateChange: (e: any) => {
            const kind = stationRef.current.kind;
            if (e.data === YT.PlayerState.PLAYING) {
              skipsRef.current = 0;
              setPlaying(true);
              if (kind === "pop") checkDrift();
              else if (kind === "video" && pendingLoopSync.current) {
                pendingLoopSync.current = false;
                e.target.seekTo(loopOffset(e.target.getDuration?.() ?? 0), true);
              }
            } else if (e.data === YT.PlayerState.ENDED && kind === "video") {
              e.target.seekTo(0, true);
              e.target.playVideo();
            } else if (e.data === YT.PlayerState.ENDED && kind === "pop") {
              setPlaying(false);
              const cur = currentRef.current;
              const now = slotAt(radioNow());
              // Listed durations are rounded, so a track can end just before its slot does.
              const sameSlot = cur && now.item === cur.item && Math.abs(now.startMs - cur.startMs) < 5000;
              play(sameSlot ? nextSlot(now) : now);
            } else if (e.data === YT.PlayerState.PAUSED) {
              setPlaying(false);
            }
          },
          onError: () => {
            const failed = stationRef.current;
            if (failed.kind === "video") {
              pendingLoopSync.current = false;
              const back = prevStationRef.current === failed.id ? DEFAULT_STATION_ID : prevStationRef.current;
              tuneRef.current(back, false, false);
              announceExpired(failed.id);
              return;
            }
            const cur = currentRef.current;
            if (failed.kind !== "pop" || !cur || skipsRef.current >= MAX_SKIPS) return;
            skipsRef.current += 1;
            const next = nextSlot({ item: cur.item, startMs: cur.startMs, offset: 0 });
            play({ ...next, offset: 0, startMs: radioNow() });
          },
        },
      });
    });

    const drift = window.setInterval(() => {
      if (!document.hidden) checkDrift();
    }, DRIFT_CHECK_MS);
    // Ads are cut out of one long video with `endSeconds`, which doesn't always fire ENDED on time.
    const boundary = window.setInterval(() => {
      const cur = currentRef.current;
      if (!cur || stationRef.current.kind !== "pop") return;
      if ((radioNow() - cur.startMs) / 1000 >= cur.item.duration + BOUNDARY_GRACE_S) play(slotAt(radioNow()));
    }, BOUNDARY_CHECK_MS);
    const onVisible = () => {
      if (!document.hidden) checkDrift();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(drift);
      window.clearInterval(boundary);
      document.removeEventListener("visibilitychange", onVisible);
      playerRef.current?.destroy?.();
      playerRef.current = null;
      readyRef.current = false;
      host.remove();
    };
  }, [checkDrift, play, applyVolume]);

  useEffect(() => {
    const url = station.icon;
    const cache = iconsRef.current;
    if (cache.has(url)) {
      iconRef.current = cache.get(url) ?? null;
      return;
    }
    iconRef.current = null;
    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      let icon: HTMLCanvasElement | null = null;
      try {
        icon = pixelateIcon(img);
      } catch {
        icon = null;
      }
      cache.set(url, icon);
      if (!cancelled && stationRef.current.icon === url) iconRef.current = icon;
    };
    img.src = url;
    return () => {
      cancelled = true;
    };
  }, [station.icon]);

  const unmute = useCallback(() => {
    setMuted(false);
    live.current.muted = false;
    if (live.current.finePointer) {
      window.clearTimeout(volCloseTimer.current);
      setVolOpen(true);
    }
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    player.unMute();
    applyVolume();
  }, [applyVolume]);

  /** Switches what's on air. Picking a station is an explicit "I want to hear this", so it can unmute too. */
  const tune = useCallback(
    (id: string, withSound: boolean, remember = true) => {
      const st = stationById(id);
      if (remember && st.id !== stationRef.current.id) prevStationRef.current = stationRef.current.id;
      stationRef.current = st;
      setStationId(st.id);
      announceStation(st.id);
      if (withSound && st.kind !== "off") unmute();
      const player = playerRef.current;
      const ready = player && readyRef.current;
      if (st.kind === "pop") {
        play(slotAt(radioNow()));
        if (ready) player.playVideo();
      } else if (st.kind === "video") {
        currentRef.current = null;
        pendingLoopSync.current = true;
        if (ready) {
          player.loadVideoById({ videoId: st.videoId, startSeconds: 0 });
          if (live.current.muted) player.mute();
        }
      } else {
        currentRef.current = null;
        pendingLoopSync.current = false;
        setPlaying(false);
        if (ready) player.stopVideo();
      }
    },
    [play, unmute],
  );
  const tuneRef = useRef(tune);
  tuneRef.current = tune;

  useEffect(() => onStationRequest((id) => tuneRef.current(id, true)), []);

  const toggleMute = () => {
    const player = playerRef.current;
    if (muted) {
      if (stationRef.current.kind === "off") {
        tune(DEFAULT_STATION_ID, true);
        return;
      }
      unmute();
      if (player && readyRef.current && stationRef.current.kind === "pop") {
        if (player.getPlayerState() !== window.YT?.PlayerState?.PLAYING) {
          const cur = currentRef.current;
          if (cur) player.seekTo(cur.item.start + Math.max(0, (radioNow() - cur.startMs) / 1000), true);
          player.playVideo();
        } else {
          checkDrift();
        }
      } else if (player && readyRef.current) {
        player.playVideo();
      }
    } else {
      setMuted(true);
      setVolOpen(false);
      player?.mute?.();
    }
  };

  // One loop drives the seam, the pixel skin, and the smooth skin's live bits.
  useEffect(() => {
    if (!mounted) return;
    let raf = 0;
    let lastPixel = 0;
    let lastSkin: RadioSkin = "neon";
    const frame = (now: number) => {
      const { p: px, muted: m, playing: pl, muteHover: mh } = live.current;
      const widget = widgetRef.current;
      if (widget) {
        const stop = document.querySelector("[data-radio-stop]");
        const base = parseFloat(getComputedStyle(widget).bottom) || 0;
        const stopTop = stop ? stop.getBoundingClientRect().top : Infinity;
        const lift = Math.max(0, Math.round(window.innerHeight - base - (stopTop - RADIO_STOP_GAP)));
        const transform = lift ? `translateY(${-lift}px)` : "";
        if (widget.style.transform !== transform) widget.style.transform = transform;
      }
      const els = sections.map((s) => document.getElementById(s.id));
      const height = RADIO_H * px;
      const [a, b, hit] = widget ? pixelSpan(widget, height, els, px) : [0, 0, -1];
      const pixelShown = b > a;
      const smoothShown = b - a < height;
      const sk = hit >= 0 ? sections[hit].skin : lastSkin;
      if (sk !== lastSkin) {
        lastSkin = sk;
        lastPixel = 0;
        setSkin(sk);
      }
      const vol = volRef.current;
      if (vol) {
        const vh = VOL.h * px;
        const [va, vb] = pixelSpan(vol, vh, els, px);
        if (volPixelRef.current) volPixelRef.current.style.clipPath = `inset(${va}px 0 ${vh - vb}px 0)`;
        if (volSmoothRef.current) volSmoothRef.current.style.clipPath = smoothClip(va, vb, vh);
      }
      if (pixelRef.current) pixelRef.current.style.clipPath = `inset(${a}px 0 ${height - b}px 0)`;
      if (smoothRef.current) smoothRef.current.style.clipPath = smoothClip(a, b, height);
      if (seamRef.current) {
        const edge = a > 0 ? a : b;
        seamRef.current.style.transform = `translateY(${edge - px / 2}px)`;
        seamRef.current.style.opacity = pixelShown && smoothShown ? "1" : "0";
      }

      const cur = currentRef.current;
      const st = stationRef.current;
      const t = now / 1000;
      const audible = pl && !m;
      let progress = 0;
      if (st.kind === "pop" && cur) progress = (radioNow() - cur.startMs) / 1000 / cur.item.duration;
      else if (st.kind === "video" && readyRef.current) {
        const dur = playerRef.current?.getDuration?.() ?? 0;
        progress = dur > 0 ? (playerRef.current?.getCurrentTime?.() ?? 0) / dur : 0;
      }

      if (smoothShown) {
        if (progressRef.current) progressRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, progress))})`;
        const mq = marqueeRef.current;
        if (mq) {
          const first = mq.firstElementChild as HTMLElement | null;
          const w = first ? first.offsetWidth / px : 0;
          mq.style.transform = `translateX(${-marqueeOffset(t, w, BOX.title.w) * px}px)`;
          if (mq.lastElementChild instanceof HTMLElement) mq.lastElementChild.style.display = w > BOX.title.w ? "" : "none";
        }
        eqLevels(t, audible).forEach((lvl, i) => {
          const bar = eqRefs.current[i];
          if (bar) bar.style.transform = `scaleY(${Math.max(0.15, lvl)})`;
        });
      }

      const ctx = canvasRef.current?.getContext("2d");
      if (ctx && pixelShown && now - lastPixel >= 1000 / PIXEL_FPS) {
        lastPixel = now;
        const r = readout(st, cur ? cur.item : null);
        drawPixelRadio(ctx, {
          t,
          title: pixelSafe(r.title),
          station: pixelSafe(st.kind === "pop" ? (cur?.item.ad ? AD_BREAK_LABEL : STATION_LABEL) : r.sub),
          progress,
          muted: m,
          live: audible,
          muteHover: mh,
          icon: iconRef.current,
        }, sk);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [mounted, sections]);

  const { title, sub } = readout(station, item);
  const W = RADIO_W * p;
  const H = RADIO_H * p;

  const widget = (
    <div
      ref={widgetRef}
      className="intro-ui fixed bottom-4 right-4 z-[60] select-none md:bottom-6 md:right-6"
      style={{ width: W, height: H }}
      role="region"
      aria-label={station.kind === "off" ? "Radio off" : `Now playing: ${title}, ${sub}`}
      onMouseEnter={() => window.clearTimeout(volCloseTimer.current)}
      onMouseLeave={() => {
        if (!dragging) scheduleVolumeClose();
      }}
    >
      {volOpen && (
        <div
          ref={volRef}
          role="slider"
          tabIndex={0}
          aria-label="Radio volume"
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={volume}
          className="custom-cursor-clickable absolute touch-none outline-none"
          style={{ left: VOL.x * p, top: -(VOL.h + VOL.gap) * p, width: VOL.w * p, height: VOL.h * p }}
          onKeyDown={onVolumeKey}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            volumeFromPointer(e.clientY);
          }}
          onPointerMove={(e) => {
            if (dragging) volumeFromPointer(e.clientY);
          }}
          onPointerUp={(e) => {
            e.currentTarget.releasePointerCapture(e.pointerId);
            setDragging(false);
            if (!widgetRef.current?.matches(":hover")) scheduleVolumeClose();
          }}
          onPointerCancel={() => setDragging(false)}
        >
          <div ref={volPixelRef} className="absolute inset-0">
            <canvas ref={volCanvasRef} width={VOL.w} height={VOL.h} className="retro-racer-hud block h-full w-full" aria-hidden="true" />
          </div>
          <div ref={volSmoothRef} className="absolute inset-0" style={{ clipPath: `inset(${VOL.h * p}px 0 0 0)` }} aria-hidden="true">
            <div
              className="absolute inset-y-0 border border-[#f5f0e6]/70 bg-black/85 text-[#f5f0e6] backdrop-blur-md"
              style={{ left: ((VOL.w - SMOOTH_VOL_W) / 2) * p, width: SMOOTH_VOL_W * p }}
            >
              <div
                className="absolute inset-x-0 top-0 flex items-center justify-center font-bold leading-none tabular-nums"
                style={{ height: (VOL_TRACK.y - 1) * p, fontSize: 4.4 * p }}
              >
                {volume}
              </div>
              <div
                className="absolute overflow-hidden bg-[#f5f0e6]/15"
                style={{
                  left: ((SMOOTH_VOL_W - SMOOTH_TRACK_W) / 2) * p - 1,
                  width: SMOOTH_TRACK_W * p,
                  top: VOL_TRACK.y * p - 1,
                  height: VOL_TRACK.h * p,
                }}
              >
                <div
                  className="absolute inset-x-0 bottom-0 bg-white transition-[height] duration-75"
                  style={{ height: `${volume}%` }}
                />
                <div
                  className="absolute inset-x-0 bg-white"
                  style={{
                    height: Math.max(2, p),
                    bottom: `calc(${volume}% - ${Math.max(2, p) / 2}px)`,
                    boxShadow: dragging ? "0 0 6px 1px rgba(255,255,255,0.8)" : "none",
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pixel skin, shown while the widget overlaps the hero. */}
      <div ref={pixelRef} className="absolute inset-0" style={{ clipPath: "inset(0 0 0 0)" }}>
        <canvas
          ref={canvasRef}
          width={RADIO_W}
          height={RADIO_H}
          className="retro-racer-hud block h-full w-full"
          aria-hidden="true"
        />
      </div>

      {/* Smooth skin, matching the rest of the site. */}
      <div
        ref={smoothRef}
        className="absolute inset-0 overflow-hidden border border-[#f5f0e6]/70 bg-black/85 text-[#f5f0e6] backdrop-blur-md"
        style={{ clipPath: `inset(${H}px 0 0 0)` }}
        aria-hidden="true"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={station.icon} alt="" className="absolute object-contain" style={box(BOX.icon, p)} />
        <div
          className="absolute flex items-center whitespace-nowrap font-medium uppercase leading-none tracking-[0.2em] text-[#f5f0e6]/60"
          style={{ ...box(BOX.label, p), fontSize: 3.4 * p }}
        >
          Now playing
        </div>
        <div className="absolute flex items-end gap-[2px]" style={box(BOX.eq, p)}>
          {Array.from({ length: EQ_BARS }, (_, i) => (
            <div
              key={i}
              ref={(el) => {
                eqRefs.current[i] = el;
              }}
              className="h-full flex-1 origin-bottom bg-[#f5f0e6]"
            />
          ))}
        </div>
        <div className="absolute overflow-hidden" style={{ ...box(BOX.title, p), height: (BOX.title.h + 3) * p, top: (BOX.title.y - 1.5) * p }}>
          <div ref={marqueeRef} className="flex h-full items-center whitespace-nowrap font-light uppercase leading-none" style={{ fontSize: 5.6 * p, gap: MARQUEE_GAP * p }}>
            <span>{title}</span>
            <span>{title}</span>
          </div>
        </div>
        <div
          className="absolute flex items-center whitespace-nowrap uppercase leading-none tracking-[0.12em] text-[#f5f0e6]/70"
          style={{ ...box(BOX.station, p), fontSize: 3.4 * p }}
        >
          {sub}
        </div>
        <div className="absolute bg-[#f5f0e6]/20" style={box(BOX.progress, p)}>
          <div ref={progressRef} className="h-full w-full origin-left bg-[#f5f0e6]" style={{ transform: "scaleX(0)" }} />
        </div>
        <div
          className="absolute flex items-center justify-center border transition-colors duration-150"
          style={{
            ...box(BOX.mute, p),
            borderColor: CREAM,
            background: muteHover ? CREAM : "transparent",
            color: muteHover ? "#000" : CREAM,
          }}
        >
          <SpeakerIcon muted={muted} size={8 * p} />
        </div>
      </div>

      {/* The "magic" line where the hero's edge crosses the widget. */}
      <div
        ref={seamRef}
        className="pointer-events-none absolute left-[-2px] right-[-2px] top-0 opacity-0"
        style={{
          height: p,
          background: "linear-gradient(90deg, #ff92cf, #78ddff, #ffe36b, #ff92cf)",
          boxShadow: "0 0 8px 2px rgba(255, 146, 207, 0.7)",
        }}
      />

      <button
        type="button"
        onClick={toggleMute}
        onMouseEnter={() => {
          setMuteHover(true);
          openVolume();
        }}
        onMouseLeave={() => setMuteHover(false)}
        onFocus={() => setMuteHover(true)}
        onBlur={() => setMuteHover(false)}
        aria-label={muted ? "Unmute radio" : "Mute radio"}
        aria-pressed={!muted}
        className="custom-cursor-clickable absolute"
        style={box(BOX.mute, p)}
      />
    </div>
  );

  return (
    <>
      <div ref={hostRef} aria-hidden="true" className="pointer-events-none fixed bottom-0 right-0 h-px w-px overflow-hidden opacity-[0.01]" />
      {mounted && createPortal(widget, document.body)}
    </>
  );
}

/** The [top, bottom) slice of `el`, snapped to whole pixels, that overlaps a pixel section, plus that section's index. */
function pixelSpan(el: HTMLElement, height: number, sections: (HTMLElement | null)[], px: number): [number, number, number] {
  const top = el.getBoundingClientRect().top;
  const snap = (v: number) => Math.max(0, Math.min(height, Math.round(v / px) * px));
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    if (!s) continue;
    const r = s.getBoundingClientRect();
    const a = snap(r.top - top);
    const b = snap(r.bottom - top);
    if (b > a) return [a, b, i];
  }
  return [0, 0, -1];
}

/** Clips the smooth skin to whatever the pixel slice leaves uncovered (one end or the other). */
function smoothClip(a: number, b: number, height: number): string {
  return a > 0 ? `inset(0 0 ${height - a}px 0)` : `inset(${b}px 0 0 0)`;
}

function SpeakerIcon({ muted, size }: { muted: boolean; size: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      {muted ? (
        <path d="M17 9l5 6M22 9l-5 6" />
      ) : (
        <>
          <path d="M16.5 8.5a5 5 0 0 1 0 7" />
          <path d="M19.5 5.5a9 9 0 0 1 0 13" />
        </>
      )}
    </svg>
  );
}

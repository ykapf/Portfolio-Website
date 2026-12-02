"use client";

import { type KeyboardEvent as ReactKeyboardEvent, useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AD_SETS, type Broadcast, type Item, type Slot, broadcastFor, nextSlot, radioNow, slotAt, syncRadioClock } from "./broadcast";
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

import { announceNowPlaying, announceStation, currentAds, onAdsChange, onStationRequest } from "./radioBus";
import { DEFAULT_STATION_ID, type GameId, type Station, stationById } from "./stations";
import { TRACKS } from "./tracks";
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
const AD_BREAK_LABEL = "AD BREAK";
const NEWS_LABEL = "WEAZEL NEWS";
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

/** A broadcast station's endless clock-derived schedule, with its own game's ad breaks unless they're switched off. */
const broadcastOf = (st: Station): Broadcast | null =>
  st.playlistId && st.game
    ? broadcastFor(st.playlistId, currentAds() ? AD_SETS[st.game] ?? null : null, TRACKS, st.talk, st.everyPart)
    : null;

/** The GTA Radio app's MP3 bucket (Cloudflare R2), laid out as <game>/<station>/<station>.mp3. */
const AUDIO_BASE = "https://pub-98fdd0dd88674bbf89e0c27c2a1937ca.r2.dev";
/** Each game's commercials are one long MP3 cut at the same timestamps as the YouTube video. */
const ADS_MP3: Partial<Record<GameId, string>> = { "gta-6": "gta-6/ads/commercials.mp3" };

/** Which MP3 plays this item, or null to play it from YouTube. */
function mp3For(st: Station, item: Item): string | null {
  if (!st.mp3 || !st.game) return null;
  return item.ad ? ADS_MP3[st.game] ?? null : st.mp3;
}

/** Marquee title and sub-line for whatever is on air. */
function readout(st: Station, item: Item | null) {
  if (st.kind === "broadcast" && item?.news) return { title: `Weazel News ${item.title}`, sub: st.name };
  if (st.kind === "broadcast" && item?.ad) return { title: item.title, sub: `Ad break · ${st.name}` };
  if (st.kind === "broadcast") return { title: item ? item.title : "", sub: st.name };
  if (st.kind === "off") return { title: "Radio off", sub: "Pick a station" };
  return { title: st.name, sub: st.host };
}

/** Station line on the pixel radio. */
function pixelStation(st: Station, item: Item | null) {
  if (st.kind !== "broadcast") return readout(st, item).sub;
  return item?.news ? NEWS_LABEL : item?.ad ? AD_BREAK_LABEL : st.short.toUpperCase();
}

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
  /** GTA VI plays from MP3s on this element; everything else plays in the YouTube frame. */
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const engineRef = useRef<"yt" | "audio">("yt");
  /** The MP3 loaded on the audio element, relative to the audio base. */
  const audioFileRef = useRef<string | null>(null);
  /** MP3s that failed to load this visit; their items fall back to YouTube. */
  const failedMp3Ref = useRef(new Set<string>());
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
    const { finePointer: fine, volume: v } = live.current;
    if (audioRef.current) audioRef.current.volume = fine ? v / 100 : 1;
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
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

  /** Hands playback to the MP3 element or the YouTube frame, silencing the other. */
  const switchEngine = useCallback((next: "yt" | "audio") => {
    const previous = engineRef.current;
    engineRef.current = next;
    if (previous === next) return;
    if (next === "yt") audioRef.current?.pause();
    else if (playerRef.current && readyRef.current) playerRef.current.stopVideo();
  }, []);

  const play = useCallback((slot: Slot) => {
    const st = stationRef.current;
    if (st.kind !== "broadcast") return;
    currentRef.current = { item: slot.item, startMs: slot.startMs };
    setItem(slot.item);
    const file = mp3For(st, slot.item);
    const audio = audioRef.current;
    if (file && audio && !failedMp3Ref.current.has(file)) {
      switchEngine("audio");
      const at = slot.item.start + Math.max(0, slot.offset);
      audio.muted = live.current.muted;
      if (audioFileRef.current === file && audio.readyState >= 1) {
        // Ads share one commercials file and talk parts follow on, so moving between them is just a seek.
        audio.currentTime = at;
      } else {
        audioFileRef.current = file;
        // The #t fragment has the browser fetch from the live point, not the top of a multi-hour file.
        audio.src = `${AUDIO_BASE}/${file}#t=${at.toFixed(1)}`;
      }
      audio.play().catch(() => {});
      return;
    }
    switchEngine("yt");
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    const { videoId, start, duration, ad, clip } = slot.item;
    player.loadVideoById({ videoId, startSeconds: start + Math.max(0, slot.offset), endSeconds: ad || clip ? start + duration : undefined });
    if (live.current.muted) player.mute();
  }, [switchEngine]);
  const playRef = useRef(play);
  playRef.current = play;

  /** Re-seeks if this device has wandered from the broadcast clock. */
  const checkDrift = useCallback(() => {
    const player = playerRef.current;
    const cur = currentRef.current;
    const b = broadcastOf(stationRef.current);
    if (!cur || !b) return;
    const expected = (radioNow() - cur.startMs) / 1000;
    if (expected >= cur.item.duration) {
      play(slotAt(b, radioNow()));
      return;
    }
    if (engineRef.current === "audio") {
      const audio = audioRef.current;
      if (!audio || audio.paused || audio.readyState < 1) return;
      const actual = audio.currentTime - cur.item.start;
      if (Math.abs(actual - expected) > DRIFT_LIMIT_S) audio.currentTime = cur.item.start + Math.max(0, expected);
      return;
    }
    if (!player || !readyRef.current) return;
    if (player.getVideoData?.()?.video_id !== cur.item.videoId) return;
    const actual = (player.getCurrentTime?.() ?? 0) - cur.item.start;
    if (Math.abs(actual - expected) > DRIFT_LIMIT_S) player.seekTo(cur.item.start + Math.max(0, expected), true);
  }, [play]);

  useEffect(() => {
    let cancelled = false;
    const host = document.createElement("div");
    hostRef.current?.appendChild(host);
    const startBroadcast = broadcastOf(stationById(DEFAULT_STATION_ID))!;
    const initial = slotAt(startBroadcast, Date.now());
    currentRef.current = { item: initial.item, startMs: initial.startMs };
    setItem(initial.item);

    Promise.all([loadYouTubeApi(), syncRadioClock()]).then(([YT]) => {
      if (cancelled) return;
      const slot = slotAt(startBroadcast, radioNow());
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
          ...(first.ad || first.clip ? { end: first.start + first.duration } : {}),
        },
        events: {
          onReady: (e: any) => {
            readyRef.current = true;
            if (live.current.muted) e.target.mute();
            else {
              e.target.unMute();
              applyVolume();
            }
            if (stationRef.current.id !== DEFAULT_STATION_ID) tuneRef.current(stationRef.current.id, false, false);
            else e.target.playVideo();
          },
          onStateChange: (e: any) => {
            if (engineRef.current !== "yt") return;
            const kind = stationRef.current.kind;
            if (e.data === YT.PlayerState.PLAYING) {
              skipsRef.current = 0;
              setPlaying(true);
              if (kind === "broadcast") checkDrift();
            } else if (e.data === YT.PlayerState.ENDED && kind === "broadcast") {
              setPlaying(false);
              const b = broadcastOf(stationRef.current);
              if (!b) return;
              const cur = currentRef.current;
              const now = slotAt(b, radioNow());
              // Listed durations are rounded, so a track can end just before its slot does.
              const sameSlot = cur && now.item === cur.item && Math.abs(now.startMs - cur.startMs) < 5000;
              play(sameSlot ? nextSlot(b, now) : now);
            } else if (e.data === YT.PlayerState.PAUSED) {
              setPlaying(false);
            }
          },
          onError: () => {
            if (engineRef.current !== "yt") return;
            const failed = stationRef.current;
            const cur = currentRef.current;
            const b = broadcastOf(failed);
            if (!b || !cur || skipsRef.current >= MAX_SKIPS) return;
            skipsRef.current += 1;
            const next = nextSlot(b, { item: cur.item, startMs: cur.startMs, offset: 0 });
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
      const b = broadcastOf(stationRef.current);
      if (!cur || !b) return;
      const grace = engineRef.current === "audio" ? 0 : BOUNDARY_GRACE_S;
      if ((radioNow() - cur.startMs) / 1000 >= cur.item.duration + grace) play(slotAt(b, radioNow()));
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

  useEffect(() => {
    const audio = new Audio();
    audio.preload = "auto";
    audioRef.current = audio;
    const active = () => engineRef.current === "audio" && !!audio.getAttribute("src");
    const onPlaying = () => {
      if (!active()) return;
      skipsRef.current = 0;
      setPlaying(true);
    };
    const onPause = () => {
      if (active()) setPlaying(false);
    };
    /** Snaps onto the schedule once the length is known, in case the #t fragment was ignored. */
    const onLoaded = () => {
      const cur = currentRef.current;
      if (!active() || !cur) return;
      const target = cur.item.start + Math.max(0, (radioNow() - cur.startMs) / 1000);
      if (Math.abs(audio.currentTime - target) > 1) audio.currentTime = target;
    };
    /** One file holds many songs or ads, so move on as soon as this item's stretch of it is done. */
    const onTime = () => {
      const cur = currentRef.current;
      if (!active() || !cur || audio.seeking) return;
      if (audio.currentTime >= cur.item.start + cur.item.duration) {
        const b = broadcastOf(stationRef.current);
        if (b) playRef.current(nextSlot(b, { item: cur.item, startMs: cur.startMs, offset: 0 }));
      }
    };
    /** A missing or unreachable MP3 plays from YouTube instead for the rest of the visit. */
    const onError = () => {
      if (!active()) return;
      if (audioFileRef.current) failedMp3Ref.current.add(audioFileRef.current);
      audioFileRef.current = null;
      audio.removeAttribute("src");
      const b = broadcastOf(stationRef.current);
      if (b) playRef.current(slotAt(b, radioNow()));
    };
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("loadedmetadata", onLoaded);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("error", onError);
    applyVolume();
    return () => {
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("loadedmetadata", onLoaded);
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    };
  }, [applyVolume]);

  useEffect(
    () =>
      onAdsChange(() => {
        const b = broadcastOf(stationRef.current);
        if (b) playRef.current(slotAt(b, radioNow()));
      }),
    [],
  );

  const unmute = useCallback(() => {
    setMuted(false);
    live.current.muted = false;
    if (live.current.finePointer) {
      window.clearTimeout(volCloseTimer.current);
      setVolOpen(true);
    }
    const audio = audioRef.current;
    if (audio) {
      audio.muted = false;
      applyVolume();
      if (engineRef.current === "audio" && audio.paused && audio.getAttribute("src")) audio.play().catch(() => {});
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
      const b = broadcastOf(st);
      if (b) {
        skipsRef.current = 0;
        play(slotAt(b, radioNow()));
      } else {
        currentRef.current = null;
        setPlaying(false);
        audioRef.current?.pause();
        if (ready) player.stopVideo();
      }
    },
    [play, unmute],
  );
  const tuneRef = useRef(tune);
  tuneRef.current = tune;

  useEffect(() => onStationRequest((id) => tuneRef.current(id, true)), []);

  useEffect(() => {
    const kind = station.kind;
    const label = kind === "off" ? "Radio" : item?.news && kind === "broadcast" ? "Weazel News" : item?.ad && kind === "broadcast" ? "Ad break" : "Now playing";
    announceNowPlaying({ label, track: kind === "broadcast" && item ? item.title : null });
  }, [station, item]);

  const toggleMute = () => {
    const player = playerRef.current;
    if (muted) {
      if (stationRef.current.kind === "off") {
        tune(DEFAULT_STATION_ID, true);
        return;
      }
      unmute();
      if (engineRef.current === "audio") {
        checkDrift();
      } else if (player && readyRef.current && stationRef.current.kind === "broadcast") {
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
      if (audioRef.current) audioRef.current.muted = true;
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
      if (st.kind === "broadcast" && cur) progress = (radioNow() - cur.startMs) / 1000 / cur.item.duration;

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
          station: pixelSafe(pixelStation(st, cur ? cur.item : null)),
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

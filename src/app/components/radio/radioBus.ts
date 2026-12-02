import { DEFAULT_STATION_ID } from "./stations";

/**
 * Tiny page-wide channel between the inline station picker and the floating
 * radio: the picker requests a station, the radio reports what's on air.
 */

const SELECT = "ykapf:radio-select";
const ON_AIR = "ykapf:radio-on-air";

let onAir = DEFAULT_STATION_ID;

export const currentStationId = () => onAir;

export function requestStation(id: string) {
  window.dispatchEvent(new CustomEvent<string>(SELECT, { detail: id }));
}

export function onStationRequest(fn: (id: string) => void) {
  const h = (e: Event) => fn((e as CustomEvent<string>).detail);
  window.addEventListener(SELECT, h);
  return () => window.removeEventListener(SELECT, h);
}

export function announceStation(id: string) {
  onAir = id;
  window.dispatchEvent(new CustomEvent<string>(ON_AIR, { detail: id }));
}

export function onStationChange(fn: (id: string) => void) {
  const h = (e: Event) => fn((e as CustomEvent<string>).detail);
  window.addEventListener(ON_AIR, h);
  return () => window.removeEventListener(ON_AIR, h);
}

const EXPIRED = "ykapf:radio-expired";

/** The station's stream can't be played (removed, private, or embedding blocked). */
export function announceExpired(id: string) {
  window.dispatchEvent(new CustomEvent<string>(EXPIRED, { detail: id }));
}

export function onStationExpired(fn: (id: string) => void) {
  const h = (e: Event) => fn((e as CustomEvent<string>).detail);
  window.addEventListener(EXPIRED, h);
  return () => window.removeEventListener(EXPIRED, h);
}

const NOW_PLAYING = "ykapf:radio-now-playing";

/** What the wheel's centre shows: the song, ad or bulletin on air, if any. */
export interface NowPlaying {
  label: string;
  track: string | null;
}

let nowPlaying: NowPlaying | null = null;

export const currentNowPlaying = () => nowPlaying;

export function announceNowPlaying(info: NowPlaying) {
  nowPlaying = info;
  window.dispatchEvent(new CustomEvent<NowPlaying>(NOW_PLAYING, { detail: info }));
}

export function onNowPlaying(fn: (info: NowPlaying) => void) {
  const h = (e: Event) => fn((e as CustomEvent<NowPlaying>).detail);
  window.addEventListener(NOW_PLAYING, h);
  return () => window.removeEventListener(NOW_PLAYING, h);
}

const ADS_CHANGE = "ykapf:radio-ads";
const ADS_STORAGE_KEY = "ykapf:radio-ads";

let adsOn: boolean | null = null;

/** Whether ad breaks (and Weazel News) play between songs; remembered across visits. */
export function currentAds(): boolean {
  if (adsOn === null) {
    try {
      adsOn = window.localStorage.getItem(ADS_STORAGE_KEY) !== "off";
    } catch {
      adsOn = true;
    }
  }
  return adsOn;
}

export function setAds(on: boolean) {
  adsOn = on;
  try {
    window.localStorage.setItem(ADS_STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Storage blocked: the choice just lasts for this visit.
  }
  window.dispatchEvent(new CustomEvent<boolean>(ADS_CHANGE, { detail: on }));
}

export function onAdsChange(fn: (on: boolean) => void) {
  const h = (e: Event) => fn((e as CustomEvent<boolean>).detail);
  window.addEventListener(ADS_CHANGE, h);
  return () => window.removeEventListener(ADS_CHANGE, h);
}

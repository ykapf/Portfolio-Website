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

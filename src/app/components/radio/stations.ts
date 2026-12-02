/**
 * Stations on the inline radio wheel: a pick from the GTA Radio app's GTA V, IV and
 * VI stations. Each follows the shared clock-derived schedule in `broadcast.ts`, with
 * its own game's ad breaks (and Weazel News where the game has it).
 */

export type StationKind = "broadcast" | "off";
export type GameId = "gta-v" | "gta-4" | "gta-6";

export interface Station {
  id: string;
  name: string;
  /** Short name for the pixel radio's station line. */
  short: string;
  host: string;
  icon: string;
  kind: StationKind;
  game?: GameId;
  /** Key into `TRACKS`: the YouTube playlist, or for GTA VI the station's long video. */
  playlistId?: string;
  /** Talk stations play their parts in order rather than shuffled. */
  talk?: boolean;
  /** Talk stations with an ad break after every part. */
  everyPart?: boolean;
  /** GTA VI stations play from the GTA Radio app's MP3s; the file sits under the audio base. */
  mp3?: string;
  /** Full-bleed square art (GTA VI) rather than a cut-out logo. */
  tile?: boolean;
}

const icon = (file: string) => `/radio/radio_icons/${file}`;

/** A GTA VI station: art, schedule key and MP3 all follow its name, like in the GTA Radio app. */
const gta6 = (id: string, name: string, host: string, videoId: string, extra: Partial<Station> = {}): Station => ({
  id: `gta-6-${id}`,
  name,
  short: name,
  host,
  icon: icon(`gta-6/${id}.jpg`),
  kind: "broadcast",
  game: "gta-6",
  playlistId: videoId,
  mp3: `gta-6/${id}/${id}.mp3`,
  tile: true,
  ...extra,
});

export const STATIONS: Station[] = [
  { id: "off", name: "Radio Off", short: "Radio off", host: "Silence", icon: icon("radio-off.png"), kind: "off" },
  {
    id: "non-stop-pop",
    name: "Non-Stop-Pop 100.7 FM",
    short: "Non-Stop-Pop FM",
    host: "Cara Delevingne",
    icon: icon("non-stop-pop-fm.png"),
    kind: "broadcast",
    game: "gta-v",
    playlistId: "PLv2IGBk7nw2N7ibp1azSzGAAHYRncfaFN",
  },
  {
    id: "radio-los-santos",
    name: "Radio Los Santos 106.1 FM",
    short: "Radio Los Santos",
    host: "Big Boy",
    icon: icon("radio-los-santos.png"),
    kind: "broadcast",
    game: "gta-v",
    playlistId: "PLgbI0QcBNn5jsj7Ju1BEgGbT0bn4bLOdS",
  },
  {
    id: "blonded",
    name: "Blonded Radio 97.8 FM",
    short: "Blonded Radio",
    host: "Frank Ocean",
    icon: icon("blonded-los-santos.webp"),
    kind: "broadcast",
    game: "gta-v",
    playlistId: "PLcOvg8kw-meHQIDTWDnRBiQp74YyD9q3a",
  },
  {
    id: "east-los",
    name: "East Los FM 106.2 FM",
    short: "East Los FM",
    host: "DJ Camilo & Don Cheto",
    icon: icon("east-los-fm.png"),
    kind: "broadcast",
    game: "gta-v",
    playlistId: "PLcOvg8kw-meGIx5lHhmyShUtHsmMdw4Fy",
  },
  {
    id: "san-juan-sounds",
    name: "San Juan Sounds",
    short: "San Juan Sounds",
    host: "Daddy Yankee & Henry Santos",
    icon: icon("gta-4/san-juan-sounds.webp"),
    kind: "broadcast",
    game: "gta-4",
    playlistId: "PLffQpMcmLcI9w8BgPIXTuV-kVhcvztQ7a",
  },
  gta6("flash-fm", "Flash FM", "Robyn & Alex", "Y_ELedvsw7U"),
  gta6("worldwide-fm", "Worldwide FM", "GTA VI", "5EEEOXYH4f4"),
  gta6("vcrr", "VCRR", "GTA VI", "LxdLqlBJIV0"),
  gta6("cocoteo-fm", "Cocoteo FM", "El Martillo & La Gata", "qtrFpZpj13g"),
  gta6("afrobank-fm", "AfroBank FM", "Burna & Palmsy", "gYU6LoX2MAw"),
  gta6("the-wipe", "The Wipe", "GTA VI", "ur_PsGA1D4U", { talk: true, everyPart: true }),
];

export const DEFAULT_STATION_ID = "non-stop-pop";

export const stationById = (id: string) => STATIONS.find((s) => s.id === id) ?? STATIONS[1];

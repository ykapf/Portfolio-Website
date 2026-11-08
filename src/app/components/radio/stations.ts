/**
 * Stations for the inline radio picker. Mirrors `public/radio/radio_list.csv`
 * (which the standalone radio page still reads), so update both together.
 * Non-Stop-Pop is the synced broadcast in `nonStopPop.ts`; the rest are single
 * long YouTube mixes.
 */

export type StationKind = "pop" | "video" | "off";

export interface Station {
  id: string;
  name: string;
  host: string;
  icon: string;
  kind: StationKind;
  videoId?: string;
}

const icon = (file: string) => `/radio/radio_icons/${file}`;

export const STATIONS: Station[] = [
  { id: "off", name: "Radio Off", host: "Silence", icon: icon("radio-off.png"), kind: "off" },
  { id: "non-stop-pop", name: "Non-Stop-Pop 100.7 FM", host: "Cara Delevingne", icon: icon("non-stop-pop-fm.png"), kind: "pop" },
  { id: "los-santos-rock", name: "Los Santos Rock Radio 102.3 FM", host: "Kenny Loggins", icon: icon("los-santos-rock-radio.png"), kind: "video", videoId: "dQsWBeMuOeU" },
  { id: "radio-los-santos", name: "Radio Los Santos 106.1 FM", host: "Big Boy", icon: icon("radio-los-santos.png"), kind: "video", videoId: "qQ3qwBRgrMU" },
  { id: "west-coast-classics", name: "West Coast Classics 95.6 FM", host: "DJ Pooh", icon: icon("west-coast-classics.webp"), kind: "video", videoId: "wnmg6CfHQ18" },
  { id: "flylo", name: "FlyLo FM", host: "Flying Lotus", icon: icon("fly-lo-fm.png"), kind: "video", videoId: "YAzCJINGWGM" },
  { id: "mirror-park", name: "Radio Mirror Park 88.9 FM", host: "Twin Shadow", icon: icon("radio-mirror-park.webp"), kind: "video", videoId: "AA3WjWD_hyM" },
  { id: "vinewood", name: "Vinewood Boulevard Radio", host: "Nate Williams & Stephen Pope", icon: icon("vinewood-boulevard-radio.webp"), kind: "video", videoId: "y-Faj25nOhM" },
  { id: "space", name: "Space 103.2", host: "Bootsy Collins", icon: icon("space.png"), kind: "video", videoId: "lCZc9y9KpY4" },
  { id: "channel-x", name: "Channel X 99.1 FM", host: "Keith Morris", icon: icon("channel-x.png"), kind: "video", videoId: "tmQqUh0xark" },
  { id: "rebel", name: "Rebel Radio 101.9 FM", host: "Jesco White", icon: icon("rebel-radio.webp"), kind: "video", videoId: "N12WWl_f3QM" },
  { id: "east-los", name: "East Los FM 106.2 FM", host: "DJ Camilo & Don Cheto", icon: icon("east-los-fm.png"), kind: "video", videoId: "iX2liYJZuJU" },
  { id: "blue-ark", name: "Blue Ark", host: 'Lee "Scratch" Perry', icon: icon("the-blue-ark.webp"), kind: "video", videoId: "osmrXqRuwJA" },
  { id: "worldwide", name: "WorldWide FM", host: "Gilles Peterson", icon: icon("worldwide-fm.png"), kind: "video", videoId: "HfZypOdkujU" },
  { id: "lowdown", name: "The Lowdown 91.1", host: "Pam Grier", icon: icon("the-lowdown.webp"), kind: "video", videoId: "oaNdiTLKlMA" },
  { id: "the-lab", name: "The Lab 94.5 FM", host: "The Alchemist and Oh No", icon: icon("the-lab.webp"), kind: "video", videoId: "4J6JK7ich6E" },
  { id: "kult", name: "K.U.L.T 99.1 FM", host: "Julian Casablancas", icon: icon("kult-fm.webp"), kind: "video", videoId: "FY9EiOllRhE" },
  { id: "blonded", name: "Blonded Radio 97.8 FM", host: "Frank Ocean", icon: icon("blonded-los-santos.webp"), kind: "video", videoId: "5lkHo8thw0I" },
  { id: "underground", name: "Los Santos Underground Radio", host: "Solomun, Dixon, Tale of Us & The Black Madonna", icon: icon("los-santos-underground-radio.png"), kind: "video", videoId: "m8HlukW1auQ" },
  { id: "ifruit", name: "iFruit Radio", host: "Danny Brown", icon: icon("ifruit-radio.webp"), kind: "video", videoId: "d0hKoOw0Wuw" },
  { id: "soulwax", name: "Soulwax FM", host: "Soulwax", icon: icon("soulwax-fm.webp"), kind: "video", videoId: "sFwcLC5HC9I" },
  { id: "motomami", name: "MOTOMAMI", host: "ROSALÍA & Arca", icon: icon("motomami.svg"), kind: "video", videoId: "xNjHCRa-pFk" },
  { id: "wctr", name: "West Coast Talk Radio 95.6 FM", host: "Various Hosts", icon: icon("wctr.webp"), kind: "video", videoId: "IhCFJnaYvnI" },
  { id: "blaine", name: "Blaine County Radio 96.5 FM", host: "Various Hosts", icon: icon("blaine-county-talk-radio.png"), kind: "video", videoId: "qAmAnyTdXog" },
  { id: "commercials", name: "GTA V Radio Commercials", host: "Los Santos' finest ads", icon: icon("gta_v.png"), kind: "video", videoId: "2QF_sZa-qk0" },
];

export const DEFAULT_STATION_ID = "non-stop-pop";

export const stationById = (id: string) => STATIONS.find((s) => s.id === id) ?? STATIONS[1];

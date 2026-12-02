/**
 * Playlist stations as "live" broadcasts: every listener hears the same song at
 * the same position, derived only from the (server-corrected) UTC clock.
 * Ported from the GTA Radio app (ykapf/GTAV-Radio, src/app/lib/broadcast.ts) with the
 * same ads, seed and on-air date, so both sites play the same thing. Only the GTA V
 * stations on the portfolio wheel are kept here; GTA IV and VI songs are in `tracks.ts`.
 * With ad breaks off the songs follow their own schedule, still clock-derived.
 */

export interface Track {
  id: string;
  title: string;
  /** Seconds. */
  duration: number;
  /** Set when the song is a chapter of a longer video: seconds into the video where it begins. */
  start?: number;
}

/**
 * Real YouTube lengths of each playlist's videos, keyed by playlist id. A playlist
 * only becomes a synced broadcast once its tracks are listed here.
 */
export const PLAYLIST_TRACKS: Record<string, Track[]> = {
  // Non-Stop-Pop 100.7 FM (DJ Cara)
  PLv2IGBk7nw2N7ibp1azSzGAAHYRncfaFN: [
    { id: "T8sWgUzuTo0", title: "1 Thing", duration: 229 },
    { id: "6N3JQkMFK2M", title: "6 Underground", duration: 233 },
    { id: "Qq3u0UWIX2s", title: "Adult Education", duration: 250 },
    { id: "ec2Dvm9QvZg", title: "Alright", duration: 223 },
    { id: "1GKX53eJHQc", title: "Anthem", duration: 247 },
    { id: "_mjgdUBhvnM", title: "Applause", duration: 212 },
    { id: "Xl9ORbZkWS8", title: "Bad Girls", duration: 233 },
    { id: "ypi5Lyv_aSA", title: "Cooler Than Me", duration: 218 },
    { id: "alaUJKV7t94", title: "Days Go By", duration: 224 },
    { id: "6V_ZMZbeT6c", title: "Don't Wanna Fall In Love", duration: 238 },
    { id: "Q7OaKc9eiX0", title: "Everything She Wants", duration: 207 },
    { id: "LD1s3afd9kU", title: "Feel Good Inc.", duration: 225 },
    { id: "47KrNuGWeLU", title: "Gimme More", duration: 209 },
    { id: "UrLwlqy2hY0", title: "Glamorous", duration: 239 },
    { id: "D9LL3B8xL5E", title: "I Want It That Way", duration: 218 },
    { id: "XDibRgVpBzo", title: "Kids", duration: 264 },
    { id: "mdA5x-f_nWE", title: "Lady (Hear Me Tonight)", duration: 229 },
    { id: "jNJ6uKeoAik", title: "Let's Go All The Way", duration: 221 },
    { id: "8S4gIGc652o", title: "Living In A Box", duration: 188 },
    { id: "LZexOk4us1M", title: "Me & U", duration: 197 },
    { id: "wBAMAawyi20", title: "Meet Me Halfway", duration: 257 },
    { id: "9_7hTRoPRF8", title: "Midnight City", duration: 246 },
    { id: "jRg-i57w_f4", title: "Moves Like Jagger", duration: 205 },
    { id: "9fL7L75Ez5g", title: "Music Sounds Better With You", duration: 264 },
    { id: "zqb3iI21dyc", title: "New Sensation", duration: 225 },
    { id: "cwU5qJv-4DQ", title: "On Our Own", duration: 286 },
    { id: "r_46nwoB6uQ", title: "Only Girl (In The World)", duration: 238 },
    { id: "u2NDyds48ek", title: "Promises, Promises", duration: 228 },
    { id: "N2kBYUhW_cc", title: "Pure Shores", duration: 275 },
    { id: "fKsm6cw1b5g", title: "Scandalous", duration: 242 },
    { id: "ivKosHJM0Io", title: "Send Me An Angel", duration: 234 },
    { id: "qhzlIZdBsmo", title: "Smalltown Boy", duration: 278 },
    { id: "dpSTP_5WNW0", title: "Something Got Me Started", duration: 300 },
    { id: "CelMDlpTbDs", title: "Tape Loop", duration: 231 },
    { id: "h4igSWmbGO4", title: "Tell It To My Heart", duration: 224 },
    { id: "Oe-OkX-rEv4", title: "Tennis Court", duration: 202 },
    { id: "pntr19zqj-k", title: "The Rhythm Of The Night", duration: 216 },
    { id: "Hofep767nOI", title: "The Time Is Now", duration: 218 },
    { id: "jBT0h_IssjU", title: "Wait", duration: 193 },
    { id: "AsNH1k60TLM", title: "West End Girls", duration: 236 },
    { id: "EPHWnaoNKf0", title: "Work", duration: 196 },
    { id: "rTYlbJ0iSzQ", title: "With Every Heartbeat", duration: 253 },
  ],
  // Radio Los Santos 106.1 FM
  "PLgbI0QcBNn5jsj7Ju1BEgGbT0bn4bLOdS": [
    { id: "o3Gea10Lh6E", title: "100s - Life Of A Mack", duration: 208 },
    { id: "B9Pe3-CH80Q", title: "AB Soul ft. Kendrick Lamar - Illuminate", duration: 303 },
    { id: "is8C2O50HZE", title: "Clyde Carson ft. The Team - Slow Down", duration: 219 },
    { id: "QISg_MWLJqk", title: "Freddie Gibbs - Still Livin'", duration: 124 },
    { id: "QerK-6ic0Oc", title: "Gangrene - Bassheads", duration: 166 },
    { id: "jcWRFWGZXhE", title: "Gucci Mane ft. Ciara - Too Hood", duration: 217 },
    { id: "pQhZVbYUQj8", title: "Jay Rock ft. Kendrick Lamar - Hood Gone Love It", duration: 246 },
    { id: "6eWx3wA78g8", title: "Kendrick Lamar - A.D.H.D", duration: 216 },
    { id: "p0sNdvVqliw", title: "Marion Band$ ft. Nipsey Hussle - Hold Up", duration: 230 },
    { id: "XNSl5-rNvt4", title: "Problem ft. Glasses Malone - Say That Then", duration: 173 },
    { id: "5TGIyZwbkNc", title: "The Game ft. 2Chainz & Rick Ross - Ali Bomaye", duration: 322 },
    { id: "ByNhCB86Igg", title: "YG - I'm a Real 1", duration: 169 },
    { id: "HHbdxqOzSRc", title: "Young Scooter Feat. Trinidad James - I Can't Wait", duration: 190 },
    { id: "nHwg8tlNalo", title: "Young Scooter - Work Feat. Gucci Mane", duration: 174 },
    { id: "c9n5m2sNyrg", title: "Travi$ Scott feat. T.I. and 2 Chainz - Upper Echelon", duration: 242 },
    { id: "cvUnX1AI_J8", title: "Skeme - Millions", duration: 249 },
    { id: "b2sedR9Aj5o", title: "ScHoolboy Q feat. Kendrick Lamar - Collard Greens", duration: 304 },
    { id: "3h4Ncf3Gj6A", title: "Problem & Iamsu! feat. Bad Lucc and Sage the Gemini - Do It", duration: 206 },
    { id: "CO8u1Cz-GSg", title: "G-Side - Relaxin'", duration: 183 },
    { id: "lS_Slrv06kQ", title: "Freddie Gibbs - Sellin' Dope", duration: 253 },
    { id: "0Jx1cotrdzY", title: "Danny Brown feat. A$AP Rocky and Zelooperz - Kush Coma", duration: 285 },
    { id: "quFJT88wDQo", title: "Chuck Inglish feat. Mac Miller & Ab-Soul - Came Thru/Easily", duration: 278 },
    { id: "FT8MYCqjFik", title: "A$AP Ferg - Work", duration: 179 },
    { id: "OOPiW6c4We0", title: "Action Bronson feat. Danny Brown - Bad News", duration: 155 },
    { id: "v7wQPnD2Li4", title: "Ace Hood feat. Future and Rick Ross - Bugatti", duration: 274 },
  ],
  // East Los FM 106.2 FM
  "PLcOvg8kw-meGIx5lHhmyShUtHsmMdw4Fy": [
    { id: "OeV5TgMW4i4", title: "Criminal Sound - El Hijo De La Cumbia Remix", duration: 260 },
    { id: "Rd4WYZAc3DE", title: "Don Cheto - El Tatuado", duration: 204 },
    { id: "Q-eNjcF9Z2A", title: "Fandango - Autos Moda y Rock and Roll", duration: 197 },
    { id: "Oj3p16-kgfs", title: "Milkman - Fresco", duration: 232 },
    { id: "OjDOH0OdimE", title: "Hechizeros Band - El Sonidito", duration: 211 },
    { id: "_tD9qvhParI", title: "Instituto Mexicano del Sonido - Es Toy", duration: 211 },
    { id: "APid3Ocd_QU", title: "LA LIGA FT ALIKA NUEVA ALIANZA - TENGO EL DON", duration: 190 },
    { id: "5FGdC2hgY-E", title: "La Sonora Dinamita - Se Me Perdio La Cadenita", duration: 162 },
    { id: "IHrDNlf_OCg", title: "La Vida Boheme - Radio Capital", duration: 281 },
    { id: "39KZftyh_uU", title: "Los ángeles negros - El rey y yo", duration: 134 },
    { id: "ohnXxdgCrQo", title: "Los Buitres De Culiacan Sinaloa - El Cocaino", duration: 162 },
    { id: "ldkqlxuS3BA", title: "Los Tigres Del Norte - La Granja", duration: 239 },
    { id: "hYAcmUP8Yr0", title: "Maldita Vecindad y los Hijos del 5to Patio - Pachuco", duration: 204 },
    { id: "YzGQ6DH4lfg", title: "Jessy Bulbo - Maldito", duration: 190 },
    { id: "H5DfpbCzl_0", title: "She's A Tease - Fiebre de Jack", duration: 211 },
  ],
  // Blonded Radio 97.8 FM
  "PLcOvg8kw-meHQIDTWDnRBiQp74YyD9q3a": [
    { id: "EMh85xr7U-w", title: "Aphex Twin - IZ-US", duration: 183 },
    { id: "ODQk0pvDaug", title: "Burial - Hiders", duration: 288 },
    { id: "dWRnszCPIOI", title: "Frank Ocean - Crack Rock", duration: 232 },
    { id: "S4uV-J_Tig8", title: "Curtis Mayfield - So In Love", duration: 323 },
    { id: "iOyouETsz7A", title: "Jay-Z - Dead Presidents II", duration: 274 },
    { id: "-pnupjc-o78", title: "Drexciya - Andreaen Sand Dunes", duration: 386 },
    { id: "JNiZbjJXHCY", title: "Frank Ocean - Chanel", duration: 218 },
    { id: "JFjS3JFaj10", title: "Frank Ocean - Ivy", duration: 260 },
    { id: "cL-lXo-aSmc", title: "Frank Ocean - Nights", duration: 316 },
    { id: "8YzuEaWFkkI", title: "Frank Ocean - Pretty Sweet", duration: 169 },
    { id: "PnUooa1nY2Y", title: "Frank Ocean - Provider", duration: 253 },
    { id: "fgTCzQhTh2E", title: "Future - Codeine Crazy", duration: 358 },
    { id: "5CQgfZLSiAg", title: "Gunna feat. Playboi Carti - YSL", duration: 162 },
    { id: "HN2AV1gF0p4", title: "Todd Rundgren - International Feel", duration: 176 },
    { id: "_KM-CMSZS88", title: "Jme feat. Giggs - Man Don't Care", duration: 218 },
    { id: "1jZ_qVVCOQ0", title: "Joy Again - On A Farm", duration: 113 },
    { id: "jhg4rgosICw", title: "Les Ya Toupas Du Zaire - Je ne bois pas beaucoup", duration: 554 },
    { id: "0GW2D01Nw_w", title: "Lil Uzi Vert - For Real", duration: 183 },
    { id: "zlDxAUExbjo", title: "MC Mack - EZ Come, EZ Go", duration: 246 },
    { id: "nhFs2WQZnDg", title: "Marvin Gaye - When Did You Stop Loving Me", duration: 386 },
    { id: "xUafJIO9N3E", title: "(Sandy) Alex G - Master", duration: 120 },
    { id: "jyY2Y9o04ro", title: "Lil Sko - Miss White Cocaine", duration: 218 },
    { id: "neOmMVKr6IU", title: "Panda Bear - Mr Noah", duration: 225 },
    { id: "DovFbsAinFk", title: "ScHoolboy Q feat. Lance Skiiiwalker - Kno Ya Wrong", duration: 337 },
    { id: "RquI-8Ljf6c", title: "Suspect - FBG", duration: 197 },
    { id: "rjxHlEJVSJw", title: "SWV - Rain", duration: 260 },
    { id: "uKBrHMerrlM", title: "Chief Keef feat. King Louie - Winnin", duration: 253 },
    { id: "bx0JQZuoiGY", title: "Migos - First 48", duration: 218 },
  ],
};

/** The GTA V Radio Commercials video; each ad is one of its chapters. */
const COMMERCIALS_VIDEO = "2QF_sZa-qk0";
const COMMERCIALS_END = 4452;

/** [chapter start in seconds, ad name]; an ad runs until the next chapter starts. */
const ADS: [number, string][] = [
  [0, "Alcoholla"],
  [69, "Up 'n' Atom"],
  [93, "Vinewood Health"],
  [152, "San Andreas Water & Power"],
  [190, "Righteous Slaughter 7"],
  [220, "Appropriate Associates"],
  [276, "Rehab Island"],
  [325, "Fly US"],
  [346, "Sue Murry For Governor"],
  [391, "DigiFarm"],
  [440, "Whiz Wireless"],
  [482, "Pride Not Prejudice"],
  [531, "Proposition 208"],
  [564, "Serious Cougar"],
  [594, "Epsilon Program"],
  [621, "Toeshoes"],
  [647, "Hitting Kids Works Wonders"],
  [690, "San Andreas Tourism Board"],
  [743, "LS Benders"],
  [794, "Jay's Bail Bonds"],
  [836, "Ammunation Apocalypse Kit"],
  [908, "Bravado"],
  [971, "Proposition 14"],
  [1008, "Crevis"],
  [1050, "Ovine Human Resources Academy"],
  [1099, "13 Steps To Heaven"],
  [1159, "Jock Cranley For Governor"],
  [1217, "Pisswasser"],
  [1302, "Fly US"],
  [1319, "P.I.C Prison Industrial Complex"],
  [1358, "Shark Credit Cards"],
  [1405, "Life Invader Tablet"],
  [1439, "FLEECA"],
  [1482, "Proposition 208"],
  [1508, "Cuckold Therapy"],
  [1570, "Unlock The Power"],
  [1630, "San Andreas State Lottery"],
  [1657, "Righteous Slaughter 7"],
  [1714, "YouTool"],
  [1770, "Chains of Intimacy"],
  [1806, "Preservex"],
  [1848, "Toilet Cleaner"],
  [1879, "Rectify Holistic"],
  [1927, "Hammerstein & Faust Employment Law"],
  [1972, "Darwinian Yoga"],
  [2013, "13 Steps To Heaven"],
  [2037, "Pride Not Prejudice"],
  [2097, "Lorenzo O'houlihan Dream Maker"],
  [2162, "M.M.A"],
  [2203, "Windsor Real Estate"],
  [2247, "Pontius Advanced Hand Sanitizer"],
  [2300, "Flow Water"],
  [2352, "Donate Your Car"],
  [2394, "FLEECA"],
  [2440, "Egochaser Energy Bar"],
  [2492, "Proposition 43"],
  [2527, "Night Lights"],
  [2580, "Menopause Adventures"],
  [2651, "Gastro Band Surgery"],
  [2711, "Hitting Kids Works Wonders"],
  [2736, "San Andreas Flight School"],
  [2792, "LS Benders"],
  [2851, "Floyd's Scrap Metal Emporium"],
  [2904, "Fly US"],
  [2926, "Stop Paying Your Mortgage"],
  [2970, "Bravado"],
  [3004, "Implant Outsource"],
  [3042, "Los Santos Chamber of Commerce"],
  [3102, "Larry's Used RV Sales"],
  [3155, "13 Steps To Heaven"],
  [3184, "Grand Senora Desert Tourism Board"],
  [3223, "Blaine County Savings Bank"],
  [3257, "P.I.C Prison Industrial Complex"],
  [3325, "Unlock The Power"],
  [3372, "Smoked Dreams"],
  [3435, "Epsilon Program"],
  [3464, "Buddy's Trucking"],
  [3515, "Jock Cranley For Governor"],
  [3562, "Queensbury Boxing"],
  [3611, "Crevis"],
  [3651, "DigiFarm Spin-offs"],
  [3708, "Righteous Slaughter 7"],
  [3759, "Economic Recovery Group"],
  [3794, "Lombank"],
  [3858, "Proposition 45"],
  [3909, "Chains of Intimacy"],
  [3958, "Race To Pluto"],
  [3988, "Ammunation Apocalypse Kit"],
  [4070, "San Andreas State Lottery"],
  [4094, "Grain Of Truth Food Stores"],
  [4158, "Electrotoke E-Pipe"],
  [4208, "13 Steps To Heaven"],
  [4236, "Windsor Real Estate"],
  [4297, "San Andreas Labotomy"],
  [4337, "Don's Country Store"],
  [4382, "Cumulonimbus Computing"],
];

/** One thing on air: a whole song, or one ad cut out of the commercials video. */
export interface Item {
  videoId: string;
  title: string;
  /** Seconds into the video where this item begins. */
  start: number;
  /** Seconds. */
  duration: number;
  ad: boolean;
  /** A Weazel News bulletin, which opens each ad break. */
  news?: boolean;
  /** A song cut from a longer video, so it stops at its end like an ad. */
  clip?: boolean;
}

const AD_ITEMS: Item[] = ADS.map(([start, title], i) => ({
  videoId: COMMERCIALS_VIDEO,
  title,
  start,
  duration: (i + 1 < ADS.length ? ADS[i + 1][0] : COMMERCIALS_END) - start,
  ad: true,
}));

/** Weazel News bulletins (GTA V); each ad break opens with one, in rotation. */
const NEWS: [string, string, number][] = [
  ["5wxaQai1zxM", "#1", 150],
  ["_DKogYCbmGI", "#2: Repossession", 151],
  ["0-Vj6vgtGfU", "#3: Complications", 104],
  ["lW7DgiAIUr0", "#4: Father/Son", 149],
  ["U9wtBZjnxto", "#5: Marriage Counseling", 121],
  ["rQMYbvBGbeE", "#6: The Long Stretch", 142],
  ["HjC7qfBYCL4", "#7: Friend Request", 100],
  ["tduQRoKwRUA", "#8: The Jewel Store Job [Smart Approach]", 132],
  ["yYpUS1nCKn0", "#9: The Jewel Store Job [Loud Approach]", 126],
  ["rkGldBBfadk", "#10: Nervous Ron", 103],
  ["WoKeCdDsae0", "#11: Trevor Philips Industries", 122],
  ["o6lMMW8gPdY", "#12", 124],
  ["Wgg9Rb8sclA", "#13: Friends Reunited", 83],
  ["rHF1cTe7t9w", "#14: Fame or Shame", 150],
  ["YG_Kfk93RYU", "#15: Three's Company", 131],
  ["fkGZgmcESIg", "#16: By the Book", 74],
  ["niIKL28aLhw", "#17: Hood Safari/Blitz Play Version 1", 88],
  ["1-yOuJkyY0U", "#18: Hood Safari/Blitz Play Version 2", 101],
  ["jRkT7SmaFjw", "#19: Blitz Play", 112],
  ["Lb2EZzJkzTk", "#20", 67],
  ["YdGVpS2gE78", "#21: The Merryweather Heist [Freighter]", 121],
  ["qY15kwDijTs", "#22: Eye in the Sky Version 1", 116],
  ["PzJQytD4doA", "#23: Eye in the Sky Version 2", 117],
  ["EVOA1pu-5qM", "#24", 87],
  ["g_n3D3GScfM", "#25: Caida Libre", 97],
  ["lT9kAMCrhAg", "#26: Deep Inside", 90],
  ["lDAWNYrQ8sY", "#27: Minor Turbulence", 81],
  ["lUuACp8RzzM", "#28: The Paleto Score", 106],
  ["z8UDG6IpOa8", "#29: Derailed", 113],
  ["-zMJxTbKghw", "#30: Monkey Business", 81],
  ["k3uTEMZvgf4", "#31: Bury the Hatchet", 105],
  ["o__CNLvPf-Q", "#32: The Ballad of Rocco", 50],
  ["saNCcV8IU8k", "#33: Reuniting the Family", 50],
  ["0y06K_8yC48", "#34: The Bureau Raid [Fire Crew]", 102],
  ["BoyGBU8fjDU", "#35: The Bureau Raid [Roof Entry]", 98],
  ["53wfcmJgq2U", "#36: The Wrap Up", 78],
  ["HZDogcgV4FM", "#37: Legal Trouble", 86],
  ["x5AIKHfCCRU", "#38: Meltdown", 63],
  ["qKFSkkBGIMQ", "#39: The Big Score [Subtle]", 91],
  ["oGKGbzavVI8", "#40: The Big Score [Obvious]", 91],
  ["4YT1oPOtUFc", "#41: The Third Way", 86],
  ["4YDQ80eoRp8", "#42: Paparazzo", 45],
  ["fJ2qWpKpbRo", "#43", 71],
  ["7TZEkinjQDw", "#44: Paparazzo - The Meltdown", 56],
  ["djVouRYst88", "#45: Paparazzo - The Highness", 58],
  ["n38aeWtX02c", "#46: A Starlet in Vinewood [Kill Dreyfuss]", 59],
  ["YnT-Sf9504g", "#47: Unknowing the Truth", 47],
  ["GdODclCsBjU", "#48: Vinewood Souvenirs - Willy", 58],
  ["cFGFuTjZ6AY", "#49", 64],
  ["2nObl2QyT64", "#50: Vinewood Souvenirs - Kerry", 48],
  ["gyPIkYSHW-g", "#51", 64],
  ["Vqjg54PSoQQ", "#52: Vinewood Souvenirs - Al Di Napoli", 56],
  ["hQy-IvB1fQg", "#53: Vinewood Souvenirs - The Last Act [Kill Al Di Napoli]", 48],
  ["Szbyw2QtgaM", "#54: Vinewood Souvenirs - The Last Act [Save Al Di Napoli]", 58],
  ["PREfkH67hnU", "#55: Uncalculated Risk", 59],
  ["AH745BQ5q20", "#56: The Hotel Assassination", 50],
  ["0sX9yhOGoN0", "#57: The Multi Target Assassination", 52],
  ["MCmzgyKRFrY", "#58: The Vice Assassination", 62],
  ["hI-2M7BMy74", "#59: The Bus Assassination", 58],
  ["3PPLenKTZHA", "#60: The Construction Assassination", 71],
  ["jbNlwMNScTs", "#61", 47],
  ["p7_PX7uuJ44", "#62", 75],
  ["cO5dr_AZg8A", "#63", 62],
  ["UAkmF56MuQg", "#64: Altruist Cult Shootout", 56],
  ["pGawqTVTPaU", "#65", 59],
  ["Cei-HErwhnE", "#66", 65],
  ["Vmgqef8Zf0c", "#67", 55],
  ["y90R0vxcI_E", "#68", 49],
  ["Mrf3jemVAyI", "#69", 78],
  ["vu6QG8a2dC0", "#70", 67],
  ["gzV213vvoPI", "#71", 64],
  ["XslBpHY7nfk", "#72", 38],
  ["fwKIgyqipRM", "#73", 57],
  ["a1WqdfSBxIw", "#74", 64],
  ["xpELom5XjQs", "#75", 70],
  ["tYn3kb-dGtw", "#76", 63],
  ["zR80n4OOB5s", "#77", 57],
  ["XDm_MeqOUf4", "#78", 62],
  ["zewtw5xbEWE", "#79", 67],
  ["NCJ4aLb2CO8", "#80", 62],
  ["KwdFhE3I9vQ", "#81", 62],
  ["5mfm22k8De8", "#82", 62],
  ["huSxcVYPpP4", "#83", 62],
  ["PyTw_yedBKE", "#84", 62],
  ["RS8mb_k7i-U", "#85", 62],
  ["NtNXhXnmVHU", "#86", 62],
  ["njUuQG0vhkk", "#87", 62],
  ["XjgsdFlnd38", "#88", 62],
  ["kfOlOoVhKqE", "#89", 62],
  ["b22aXb3pHLc", "#90", 62],
  ["NLlBdgJk9gs", "#91", 62],
  ["lt7PF91kgIw", "#92", 62],
  ["ziOIwpmTfjs", "#93", 47],
  ["N74xGegSbOY", "#94", 38],
  ["L7AOzPevl_I", "#95", 46],
  ["1DcUF5Cix5Q", "#96", 56],
  ["hh17xdGCSg4", "#97", 62],
  ["a5sxSUDW8D8", "#98", 59],
  ["HRtPJaBoslM", "#99", 74],
  ["MnI_P1uyZQg", "#100", 36],
  ["UAP1bLh8A1c", "#101", 61],
];

/** The GTA IV Radio Commercials video; each ad is one of its chapters (the Russian and Spanish repeats at the end are left out). */
const GTA_4_COMMERCIALS_VIDEO = "wF2m4B1ubtw";
const GTA_4_COMMERCIALS_END = 4013;

/** [chapter start in seconds, ad name]; an ad runs until the next chapter starts. */
const GTA_4_ADS: [number, string][] = [
  [0, "Full Robo Hickey Hurry Mech Battle Suit"],
  [66, "Feinburg & Van Wyck International Realty"],
  [124, "Excelsior Extreme 9"],
  [187, "Trackify tracking beacon"],
  [237, "Whiz wireless"],
  [284, "Mas Fuego energy drink"],
  [326, "Mollis Pills"],
  [389, "Mummification"],
  [449, "Trackify tracking beacon"],
  [480, "Ambulate's Motorized Scooter"],
  [537, "Alcopatch"],
  [574, "Electrolyte sports drink"],
  [638, "Al Dente's"],
  [700, "El Chamuco Roboto"],
  [767, "Wing It computer software"],
  [804, "Eugenics Inc. International"],
  [857, "Vindication Angel Curse Buster BC"],
  [924, "The Horn deodorant"],
  [963, "Radio Carbon Dating"],
  [1026, "Liberty City Gun Club"],
  [1095, "Mummification"],
  [1148, "Ambulate's Motorized Scooter"],
  [1211, "Nuca Museum"],
  [1262, "Im Rich promo"],
  [1326, "America's Next Top Hooker"],
  [1386, "VIP Luxury Ringtones"],
  [1435, "Babiesovernight.com"],
  [1484, "Banging Trash Can Lids For An Hour"],
  [1541, "Bittersweet Personal E-mail Device"],
  [1590, "Princess Robot Bubblegum"],
  [1641, "Ambulate's Motorized Scooter"],
  [1700, "Wing It computer software"],
  [1753, "Karin Dilettante"],
  [1794, "Whiz Flip cellphone"],
  [1826, "Lipurgex pill"],
  [1873, "Poppin'"],
  [1966, "Beatrix Fontaine"],
  [2022, "Waning With The Stars tv show"],
  [2057, "Weazel News promo"],
  [2103, "Male Aromatherapy Inc."],
  [2163, "Medicate Me tv show"],
  [2200, "The Science Of Crime tv show"],
  [2253, "The Horn deodorant"],
  [2302, "Alcotine Patch"],
  [2347, "Eugenics Inc. International"],
  [2408, "FLEECA credit card"],
  [2440, "VIG Insurance"],
  [2478, "Dragon Brain"],
  [2571, "Pißwasser"],
  [2621, "WTF musical"],
  [2663, "The Men's Room tv show Bas promo"],
  [2702, "Brucie's Executive Lifestyle Autos"],
  [2747, "Cryogenics"],
  [2783, "The Men's Room tv show Jeremy promo"],
  [2801, "The Serrated Edge tv show"],
  [2857, "John Hunter campaign ad"],
  [2913, "Babiesovernight.com"],
  [2955, "Bittersweet Personal E-mail Device"],
  [2989, "VIP Luxury Ringtones"],
  [3041, "Mas Fuego energy drink"],
  [3086, "Ventura's Poker Challenge tv show"],
  [3118, "The Science Of Crime tv show"],
  [3164, "Michael Graves campaign ad"],
  [3204, "Double Helix DNA Search"],
  [3240, "Hamster Harem"],
  [3276, "Medicate Me tv show"],
  [3333, "Lipurgex pill"],
  [3373, "Waning With The Stars tv show"],
  [3424, "Nuca Museum"],
  [3471, "America's Next Top Hooker"],
  [3532, "The Suburbs tv show"],
  [3584, "Civil Service computer game"],
  [3641, "FLEECA credit card"],
  [3661, "John Hunter campaign ad"],
  [3709, "ZiT"],
  [3748, "FLEECA credit card"],
  [3770, "The Science Of Crime tv show"],
  [3802, "Swinging Puppets"],
  [3834, "Pißwasser"],
  [3866, "Brucie's Executive Lifestyle Autos"],
  [3916, "Michael Graves campaign ad"],
  [3952, "FLEECA credit card"],
  [3973, "Babiesovernight.com"],
];

/** The GTA IV Weazel News Reports video. */
const GTA_4_NEWS_VIDEO = "mcf-zQ8lSFA";

/** [start in seconds, bulletin name, seconds]; each ends where the next bulletin or weather report starts. */
const GTA_4_NEWS: [number, string, number][] = [
  [0, "#1: Chaos at the Bridges", 75],
  [75, "#2: Fight Terrorism at Home", 86],
  [161, "#3: Outlaw Online Poker", 127],
  [303, "#4: Corruption Scandals", 65],
  [368, "#5: Police Brutality", 97],
  [465, "#6: Eastern Europeans", 95],
  [560, "#7: Will The Markets Crash?", 100],
  [678, "#8: Meth Is Awful", 98],
  [776, "#9: Homophobic Rant", 86],
  [862, "#10: War On Terror", 92],
  [968, "#11: Ratings Are Up", 81],
  [1049, "#12: Nightclub Bloodbath", 104],
  [1153, "#13: Are You A Sex Offender?", 115],
  [1286, "#14: Will The Bridges Open?", 93],
  [1379, "#15: Lazlow Is Back!", 108],
  [1487, "#16: Illegal Street Racing", 78],
  [1565, "#17: Biker Wars", 62],
  [1637, "#18: Dogmeat Talks", 85],
  [1722, "#19: Murder In Hove Beach", 89],
  [1811, "#20: Racing Gets Deadly", 90],
  [1901, "#21: Murder In Algonquin", 78],
  [1993, "#22: Chinatown Killing", 89],
  [2082, "#23: Charcoal 8 Alert", 78],
  [2160, "#24: Triangle Club Shootout", 73],
  [2233, "#25: Forgery Alert", 68],
  [2315, "#26: Helicopter Explosion", 100],
  [2415, "#27: Bank Heist Manhunt", 92],
  [2507, "#28: All Bridges Reopen", 83],
  [2590, "#29: Explosion In Northwood", 90],
  [2689, "#30: Prison Break", 100],
  [2789, "#31: Highspeed Subway Chase", 78],
  [2867, "#32: Bad Day For Deputy Commissioner", 68],
  [2935, "#33: Deputy Commissioner Shot Dead", 79],
  [3033, "#34: Dragon Brain Massacre", 81],
  [3114, "#35: Criminal Found Dead", 87],
  [3201, "#36: Fans Of Profesional Wrestling Are Still Breeding", 73],
  [3274, "#37: Is Your Money Fake", 100],
  [3389, "#38: Bloody Massacre In Alderney", 99],
  [3488, "#39: A City In The Midst Of A Mob Rain Of Terror", 87],
  [3575, "#40: Kerry McIntosh Sues Retreat", 93],
  [3668, "#41: Bridges Are Overrated As A Means Of Crossing Rivers", 77],
  [3764, "#42: The War On Fun Is Being Won", 106],
  [3870, "#43: Drugs That Rearrange Your DNA", 83],
  [3953, "#44: Niko Bellic Wanted By Police", 103],
  [4056, "#45: Sadness At Happiness Island", 108],
  [4178, "#46: Dead Russian Gangster", 122],
  [4300, "#47: Serial Killer Found Dead", 80],
  [4380, "#48: Dumpster Diving Can Make You A Millionaire", 100],
  [4492, "#49: Email Could Be Outlawed", 62],
  [4554, "#50: What Are Stem Cells?", 70],
  [4624, "#51: Scooter Sales Are Up 300%", 76],
  [4714, "#52: Pixelated Junk Shots", 88],
  [4802, "#53: No More Rape And Pillage", 61],
  [4863, "#54: Terror In The Skies", 74],
  [4956, "#55: Breaking WASP News", 66],
  [5022, "#56: Cluckin' Bell Eradicates Pigeon Problem", 76],
  [5098, "#57: Gambling Encourages Longevity", 59],
  [5171, "#58: Is Your Scout Leader Touching Your Kids", 58],
  [5229, "#59: Hooker Accused Of Not Being A Hooker", 59],
  [5308, "#60: Nine Hour Orgasm", 72],
  [5380, "#61: Does Email Cause Heart Disease", 61],
  [5441, "#62: Super Kids To Be Showcased", 83],
  [5540, "#63: Slim People Are Starting To Suffer", 63],
  [5603, "#64: Meth S'il Vous Plait", 55],
  [5658, "#65: Drugs Scandal In The Finance Industry", 72],
  [5745, "#66: Beer Shocker", 68],
  [5813, "#67: 450lb Gorilla Kills 4 People", 69],
  [5898, "#68: Bong Hits While Eating Pizza", 67],
  [5965, "#69: Police Found Dead", 143],
  [6108, "#70: Terror Alert", 124],
  [6245, "#71: Prison Convoy Hijacked", 143],
  [6388, "#72: Chaos At The Airport", 120],
  [6508, "#73: The Party Is Over", 144],
  [6666, "#74: Beat These Inmates", 116],
  [6782, "#75: British Official Loses Laptop", 105],
  [6887, "#76: Designer Hybrid Dogs", 128],
  [7027, "#77: Los Santos Teen Badly Burnt", 69],
  [7096, "#78: Dukes Woman Contracts West Nile Virus", 83],
  [7194, "#79: Coked Up Psychopath", 95],
  [7289, "#80: Are You Carpooling With A Rapist", 108],
  [7411, "#81: Bar Snack Becomes Killing Machine", 96],
  [7507, "#82: Meth Lab Found", 78],
  [7604, "#83: Emoticons Are Cancer", 82],
  [7686, "#84: American Porn Industry Suffers", 122],
  [7826, "#85: Murder In The Harbour", 135],
  [7961, "#86: Multiple Blasts Rock The City", 167],
  [8145, "#87: Bahama Mamas Shootout", 132],
  [8290, "#88: Helicopters Of Death", 155],
  [8460, "#89: Murder And Mayhem", 148],
  [8626, "#90: Vinewood Movie", 147],
  [8788, "#91: Shootouts Rage Across The City", 109],
  [8912, "#92: Are You Pregnant App", 88],
  [9016, "#93: Dork News", 98],
  [9127, "#94: Hip And Edgey", 82],
  [9220, "#95: Sucker For Pie Charts", 91],
  [9324, "#96: Female Teen Gymnast", 101],
  [9471, "#97: Los Santos Bulimia Capital", 89],
  [9607, "#98: Designer Cupcake Haters", 90],
  [9743, "#99: Health News", 82],
  [9872, "#100: Titty Magazines Effected By Recession", 92],
  [10007, "#101: Market Executives Are Soulless", 95],
];

/** The GTA VI radio ads video; each ad is one of its chapters (the 4-second intro is left out). */
const GTA_6_COMMERCIALS_VIDEO = "RDjth8a8TCg";
const GTA_6_COMMERCIALS_END = 1800;

/** [chapter start in seconds, ad name]; an ad runs until the next chapter starts. */
const GTA_6_ADS: [number, string][] = [
  [4, "Real Intelligence"],
  [54, "Maibatsu Boomazoom Mobility Scooter"],
  [81, "Leonida Highway Patrol"],
  [124, "Whirlwind Insurance"],
  [159, "Fracking for Freedom (Global Energy Workers Union)"],
  [212, "Right Wing (Weazel)"],
  [246, "Jackhammer Protein"],
  [281, "Eager Beaver"],
  [328, "Prairie Sandwich"],
  [379, "Poco"],
  [414, "Bet Junkie"],
  [451, "1-999-LOSER Gambling Helpline"],
  [490, "Vapid-a-thon"],
  [536, "Turtle Toilet Paper"],
  [569, "Cruise Air"],
  [622, "Delights Cabaret"],
  [658, "Shark Bowl (Weazel)"],
  [711, "Leonida Pest Control"],
  [743, "Roger's Shooting Range"],
  [782, "Port Gellhorn Stripping School"],
  [830, "King Gator Adventure Golf"],
  [872, "Uncle Jack's Liquor Store"],
  [919, "Kitty Rooster Dusty Trails Contest"],
  [982, "Burger Shot - Ethically Sourced"],
  [1030, "The Johnsons (Weazel)"],
  [1057, "Wonder Whale Artist Village"],
  [1098, "VCPD Recruitment"],
  [1156, "Bravado Bison"],
  [1222, "Patriot Beer"],
  [1263, "Ambrosia Raceway"],
  [1298, "Time Jackers Rewind"],
  [1352, "Pee Wee's Chicken"],
  [1393, "Griffin's Shooting Range"],
  [1432, "Richardson Hunting Supplies"],
  [1465, "Narcadone"],
  [1505, "Farmer Scrumpy's"],
  [1561, "Joy System Vibrator by Unite"],
  [1604, "Vote No on Fracking (Globe Oil)"],
  [1638, "Gellhorn Race Track"],
  [1672, "Dignity Lager"],
  [1700, "Albany Cavalcade III"],
  [1728, "Zombix"],
  [1762, "Faminol"],
];

const GTA_6_AD_ITEMS: Item[] = GTA_6_ADS.map(([start, title], i) => ({
  videoId: GTA_6_COMMERCIALS_VIDEO,
  title,
  start,
  duration: (i + 1 < GTA_6_ADS.length ? GTA_6_ADS[i + 1][0] : GTA_6_COMMERCIALS_END) - start,
  ad: true,
}));

/** A game's commercials plus the Weazel News bulletins that open each of its ad breaks (GTA VI has no news, so its breaks are ads only). */
export interface AdSet {
  id: string;
  ads: Item[];
  news: Item[];
  newsTotal: number;
  /** newsPrefix[i] is the length of bulletins 0..i-1, so any run of the rotation sums in constant time. */
  newsPrefix: number[];
}

function adSet(id: string, ads: Item[], news: Item[]): AdSet {
  return {
    id,
    ads,
    news,
    newsTotal: news.reduce((s, it) => s + it.duration, 0),
    newsPrefix: news.reduce((acc, it) => (acc.push(acc[acc.length - 1] + it.duration), acc), [0]),
  };
}

const GTA_4_AD_ITEMS: Item[] = GTA_4_ADS.map(([start, title], i) => ({
  videoId: GTA_4_COMMERCIALS_VIDEO,
  title,
  start,
  duration: (i + 1 < GTA_4_ADS.length ? GTA_4_ADS[i + 1][0] : GTA_4_COMMERCIALS_END) - start,
  ad: true,
}));

/** Ad breaks by game; games without an entry have none. */
export const AD_SETS: Record<string, AdSet> = {
  "gta-v": adSet(
    "gta-v",
    AD_ITEMS,
    NEWS.map(([videoId, title, duration]) => ({ videoId, title, start: 0, duration, ad: true, news: true })),
  ),
  "gta-4": adSet(
    "gta-4",
    GTA_4_AD_ITEMS,
    GTA_4_NEWS.map(([start, title, duration]) => ({ videoId: GTA_4_NEWS_VIDEO, title, start, duration, ad: true, news: true })),
  ),
  "gta-6": adSet("gta-6", GTA_6_AD_ITEMS, []),
};

/** Length of the first `count` bulletins of the endless rotation. */
const newsBefore = (set: AdSet, count: number) =>
  set.news.length ? Math.floor(count / set.news.length) * set.newsTotal + set.newsPrefix[count % set.news.length] : 0;

type Range = readonly [number, number];
const SONGS_PER_BLOCK: Range = [3, 5];
const ADS_PER_BREAK: Range = [3, 6];
/** Talk stations with a break after every part (GTA VI's The Wipe) keep each break short. */
const EVERY_PART: { block: Range; ads: Range } = { block: [1, 1], ads: [1, 3] };
/** Two shuffled passes of the songs share one shuffled pass of every ad, which keeps breaks within 3-6 ads. */
const SONG_PASSES = 2;
/** Safety stop for the ad-pass search; no real station gets near it. */
const MAX_AD_PASSES = 20;
const sum = (items: Item[]) => items.reduce((s, it) => s + it.duration, 0);

/** Short playlists need more song passes per program, or there aren't enough song blocks to hold every ad break. */
function songPasses(count: number, set: AdSet | null, block: Range, adsPerBreak: Range): number {
  let passes = SONG_PASSES;
  if (!set) return passes;
  while (Math.floor((count * passes) / block[0]) < Math.ceil(set.ads.length / adsPerBreak[1])) passes++;
  return passes;
}

/** The broadcast "went on air" here; changing it reshuffles everyone's schedule. */
const ON_AIR = Date.UTC(2024, 0, 1);

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], rand: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** Splits `total` into `n` random sizes, each within [min, max]. Needs n*min <= total <= n*max. */
function split(total: number, n: number, [min, max]: readonly [number, number], rand: () => number): number[] {
  const sizes = new Array<number>(n).fill(min);
  let rem = total - n * min;
  while (rem > 0) {
    const i = Math.floor(rand() * n);
    if (sizes[i] < max) {
      sizes[i] += 1;
      rem -= 1;
    }
  }
  return sizes;
}

/** A playlist's endless schedule, with or without ad breaks. */
export interface Broadcast {
  songs: Item[];
  /** The game's ads and news, or null when ad breaks are off. */
  adSet: AdSet | null;
  /** Talk stations play their segments in order rather than shuffled. */
  ordered: boolean;
  passes: number;
  /** Songs between breaks, and ads in each break. */
  block: Range;
  adsPerBreak: Range;
  /** Times every ad plays per program; more than once only when a long station has few ads (GTA VI). */
  adPasses: number;
  /** Ad breaks per program; each opens with the next Weazel News bulletin in rotation. */
  breaks: number;
  /** Program length without its news; every program holds the same songs and ads. */
  base: number;
  cachedProgram: number;
  cachedItems: Item[];
}

const broadcasts: Record<string, Broadcast> = {};

export function broadcastFor(playlistId: string, set: AdSet | null, library: Record<string, Track[]>, ordered = false, everyPart = false): Broadcast | null {
  const tracks = library[playlistId];
  if (!tracks?.length) return null;
  const key = `${playlistId}:${set ? set.id : "no-ads"}`;
  if (!broadcasts[key]) {
    const songs = tracks.map((t) => ({ videoId: t.id, title: t.title, start: t.start ?? 0, duration: t.duration, ad: false, clip: t.start !== undefined }));
    const block = everyPart ? EVERY_PART.block : SONGS_PER_BLOCK;
    const adsPerBreak = everyPart ? EVERY_PART.ads : ADS_PER_BREAK;
    const passes = songPasses(songs.length, set, block, adsPerBreak);
    const count = songs.length * passes;
    const adCount = set?.ads.length ?? 0;
    const fewestBreaks = (ads: number) => Math.max(Math.ceil(count / block[1]), Math.ceil(ads / adsPerBreak[1]));
    const mostBreaks = (ads: number) => Math.min(Math.floor(count / block[0]), Math.floor(ads / adsPerBreak[0]));
    // Too few ads to fill every break between this many songs: play them more than once a program, or the split below never finishes.
    let adPasses = 1;
    while (set && adPasses < MAX_AD_PASSES && fewestBreaks(adCount * adPasses) > mostBreaks(adCount * adPasses)) adPasses++;
    const fewest = fewestBreaks(adCount * adPasses);
    const most = mostBreaks(adCount * adPasses);
    broadcasts[key] = {
      songs,
      adSet: set,
      ordered,
      passes,
      block,
      adsPerBreak,
      adPasses,
      breaks: set ? Math.round((fewest + most) / 2) : 0,
      base: passes * sum(songs) + (set ? adPasses * sum(set.ads) : 0),
      cachedProgram: -1,
      cachedItems: [],
    };
  }
  return broadcasts[key];
}

/** Seconds from going on air to the start of program `index`. */
const programStart = (b: Broadcast, index: number) => index * b.base + (b.adSet ? newsBefore(b.adSet, index * b.breaks) : 0);

/** One full program: song blocks and ad breaks alternating, freshly shuffled each time round. */
function programFor(b: Broadcast, index: number): Item[] {
  if (index === b.cachedProgram) return b.cachedItems;
  const rand = mulberry32(index * 2654435761 + 0x5eed);
  const songs: Item[] = [];
  for (let pass = 0; pass < b.passes; pass++) songs.push(...(b.ordered ? b.songs : shuffled(b.songs, rand)));
  let items: Item[];
  if (!b.adSet) {
    items = songs;
  } else {
    const { news } = b.adSet;
    const ads: Item[] = [];
    for (let pass = 0; pass < b.adPasses; pass++) ads.push(...shuffled(b.adSet.ads, rand));
    const blockSizes = split(songs.length, b.breaks, b.block, rand);
    const breakSizes = split(ads.length, b.breaks, b.adsPerBreak, rand);
    items = [];
    let s = 0;
    let a = 0;
    for (let k = 0; k < b.breaks; k++) {
      for (let j = 0; j < blockSizes[k]; j++) items.push(songs[s++]);
      if (news.length) items.push(news[(index * b.breaks + k) % news.length]);
      for (let j = 0; j < breakSizes[k]; j++) items.push(ads[a++]);
    }
  }
  b.cachedProgram = index;
  b.cachedItems = items;
  return items;
}

export interface Slot {
  item: Item;
  /** Seconds into the item. */
  offset: number;
  /** Epoch ms at which this item started on air. */
  startMs: number;
}

/** What is on air at `nowMs`. */
export function slotAt(b: Broadcast, nowMs: number): Slot {
  const t = (nowMs - ON_AIR) / 1000;
  const average = b.base + (b.adSet?.news.length ? (b.breaks * b.adSet.newsTotal) / b.adSet.news.length : 0);
  let index = Math.floor(t / average);
  while (index > 0 && programStart(b, index) > t) index--;
  while (programStart(b, index + 1) <= t) index++;
  let rem = t - programStart(b, index);
  const items = programFor(b, index);
  for (let i = 0; i < items.length; i++) {
    const d = items[i].duration;
    if (rem < d) return { item: items[i], offset: rem, startMs: nowMs - rem * 1000 };
    rem -= d;
  }
  const last = items[items.length - 1];
  return { item: last, offset: last.duration, startMs: nowMs - last.duration * 1000 };
}

/** The slot that follows the one starting at `startMs`. */
export function nextSlot(b: Broadcast, slot: Slot): Slot {
  const boundary = slot.startMs + slot.item.duration * 1000 + 1;
  return { ...slotAt(b, boundary), offset: 0 };
}

let clockOffset = 0;
let clockSynced: Promise<void> | null = null;

/** Corrects for a wrong device clock using the server's time, so devices agree. */
export function syncRadioClock(): Promise<void> {
  if (!clockSynced) {
    clockSynced = (async () => {
      try {
        const sent = Date.now();
        const res = await fetch("/api/radio-clock", { cache: "no-store" });
        const { now } = (await res.json()) as { now: number };
        const received = Date.now();
        clockOffset = now + (received - sent) / 2 - received;
      } catch {
        clockOffset = 0;
      }
    })();
  }
  return clockSynced;
}

export function radioNow(): number {
  return Date.now() + clockOffset;
}

/** Long mixes have no published schedule, so everyone joins at the same point of a clock-derived loop. */
export const loopOffset = (duration: number) => (duration > 0 ? (radioNow() / 1000) % duration : 0);

/** Lengths of the single-video stations, so they load straight onto the shared loop; unlisted ones seek there once playing. */
export const MIX_LENGTHS: Record<string, number> = {
  IhCFJnaYvnI: 5815, // West Coast Talk Radio
  qAmAnyTdXog: 5079, // Blaine County Radio
  [COMMERCIALS_VIDEO]: COMMERCIALS_END, // GTA V Radio Commercials
};

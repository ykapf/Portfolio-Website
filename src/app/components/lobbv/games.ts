export const SITE_URL = "https://www.lobbv.com";

export type LobbvGame = {
  /** Also the cover file name in public/projects/lobbv/covers. */
  id: string;
  name: string;
  /** Can be played alone, so it opens straight into the game instead of a new room. */
  solo?: boolean;
};

export const GAMES: LobbvGame[] = [
  { id: "spy-words", name: "Spy Words" },
  { id: "sketchy", name: "Sketchy" },
  { id: "pinpoint", name: "Pinpoint", solo: true },
  { id: "five-letters", name: "Five Letters", solo: true },
  { id: "imposter", name: "Imposter" },
  { id: "casino", name: "Casino" },
  { id: "okey", name: "Okey" },
  { id: "colour-clash", name: "Colour Clash" },
  { id: "ludo", name: "Ludo" },
  { id: "battleships", name: "Battleships" },
  { id: "dominoes", name: "Dominoes" },
  { id: "memory", name: "Memory Match" },
  { id: "tavla", name: "Tavla" },
  { id: "quiz-night", name: "Quiz Night" },
  { id: "big-fib", name: "Big Fib" },
  { id: "four-in-a-row", name: "Four in a Row" },
  { id: "most-likely", name: "Most Likely" },
  { id: "category-rush", name: "Category Rush" },
  { id: "wolf-hollow", name: "Wolf Hollow" },
  { id: "dots-and-boxes", name: "Dots and Boxes" },
  { id: "snakes-and-ladders", name: "Snakes and Ladders" },
  { id: "forehead", name: "Forehead" },
  { id: "hangman", name: "Hangman" },
  { id: "draughts", name: "Draughts" },
  { id: "five-dice", name: "Five Dice" },
  { id: "reversi", name: "Reversi" },
  { id: "mancala", name: "Mancala" },
  { id: "two-truths", name: "Two Truths" },
  { id: "cheat", name: "Cheat" },
  { id: "same-brain", name: "Same Brain" },
  { id: "big-hunt", name: "The Big Hunt" },
];

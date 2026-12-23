import Image from "next/image";
import styles from "./CoverWall.module.css";
import { GAMES, SITE_URL, type LobbvGame } from "./games";

const ROWS = 3;
const perRow = Math.ceil(GAMES.length / ROWS);
const rows = Array.from({ length: ROWS }, (_, i) => GAMES.slice(i * perRow, (i + 1) * perRow));

/** One run of covers. Each row shows two, so the loop has no visible join. */
function CoverSet({ games, copy = false }: { games: LobbvGame[]; copy?: boolean }) {
  return (
    <ul className={`${styles.set} ${copy ? styles.copy : ""}`} aria-hidden={copy || undefined}>
      {games.map((g) => (
        <li key={g.id}>
          <a
            href={`${SITE_URL}/${g.solo ? "play" : "create"}/${g.id}`}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={copy ? -1 : undefined}
            className={`custom-cursor-clickable ${styles.tile}`}
          >
            <div className={styles.cover}>
              <Image src={`/projects/lobbv/covers/${g.id}.svg`} alt="" width={400} height={240} unoptimized />
            </div>
            <span className="block truncate px-3 py-2.5 text-sm md:px-4 md:py-3">{g.name}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Drifting rows of lobbv's game covers, each one a link to the game. */
export default function CoverWall() {
  return (
    <div className={styles.wall}>
      {rows.map((games) => (
        <div key={games[0].id} className={styles.row}>
          <div className={styles.track}>
            <CoverSet games={games} />
            <CoverSet games={games} copy />
          </div>
        </div>
      ))}
    </div>
  );
}

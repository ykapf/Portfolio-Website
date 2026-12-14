"use client";

import { useEffect, useState } from "react";

const STATS_REFRESH_MS = 5 * 60 * 1000;

type Stats = { stars: number; watchers: number; forks: number };

// Icon paths are GitHub's Octicons (16px set), so the row reads like a repo header.
const STAT_LINKS: { key: keyof Stats; one: string; many: string; path: string; icon: string }[] = [
  { key: "stars", one: "star", many: "stars", path: "stargazers", icon: "M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Zm0 2.445L6.615 5.5a.75.75 0 0 1-.564.41l-3.097.45 2.24 2.184a.75.75 0 0 1 .216.664l-.528 3.084 2.769-1.456a.75.75 0 0 1 .698 0l2.77 1.456-.53-3.084a.75.75 0 0 1 .216-.664l2.24-2.183-3.096-.45a.75.75 0 0 1-.564-.41L8 2.694Z" },
  { key: "watchers", one: "watching", many: "watching", path: "watchers", icon: "M8 2c1.981 0 3.671.992 4.933 2.078 1.27 1.091 2.187 2.345 2.637 3.023a1.62 1.62 0 0 1 0 1.798c-.45.678-1.367 1.932-2.637 3.023C11.67 13.008 9.981 14 8 14c-1.981 0-3.671-.992-4.933-2.078C1.797 10.83.88 9.576.43 8.898a1.62 1.62 0 0 1 0-1.798c.45-.677 1.367-1.931 2.637-3.022C4.33 2.992 6.019 2 8 2ZM1.679 7.932a.12.12 0 0 0 0 .136c.411.622 1.241 1.75 2.366 2.717C5.176 11.758 6.527 12.5 8 12.5c1.473 0 2.825-.742 3.955-1.715 1.124-.967 1.954-2.096 2.366-2.717a.12.12 0 0 0 0-.136c-.412-.621-1.242-1.75-2.366-2.717C10.824 4.242 9.473 3.5 8 3.5c-1.473 0-2.825.742-3.955 1.715-1.124.967-1.954 2.096-2.366 2.717ZM8 10a2 2 0 1 1-.001-3.999A2 2 0 0 1 8 10Z" },
  { key: "forks", one: "fork", many: "forks", path: "forks", icon: "M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z" },
];

/** Polls the cached repo-stats route while the tab is visible. */
function useRepoStats(slug: string) {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const res = await fetch(`/api/repo-stats?repo=${encodeURIComponent(slug)}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as Stats;
        if (alive) setStats({ stars: data.stars, watchers: data.watchers, forks: data.forks });
      } catch {
        // Keep the last good numbers (or "--") if GitHub can't be reached.
      }
    };
    load();
    const timer = window.setInterval(load, STATS_REFRESH_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [slug]);

  return stats;
}

/** Live star, watcher and fork counts for one of the repos the repo-stats route allows. */
export default function RepoStats({ slug }: { slug: string }) {
  const stats = useRepoStats(slug);
  const url = `https://github.com/${slug}`;
  return (
    <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#f5f0e6]/60" aria-label="GitHub stats">
      {STAT_LINKS.map(({ key, one, many, path, icon }) => {
        const n = stats ? stats[key] : null;
        return (
          <li key={key}>
            <a
              href={`${url}/${path}`}
              target="_blank"
              rel="noopener noreferrer"
              className="custom-cursor-clickable inline-flex items-center gap-1 transition-colors duration-150 hover:text-white focus-visible:text-white focus-visible:outline-none"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="currentColor">
                <path d={icon} />
              </svg>
              <span className="font-semibold tabular-nums text-[#f5f0e6]">{n === null ? "--" : n.toLocaleString("en-GB")}</span>
              {n === 1 ? one : many}
            </a>
          </li>
        );
      })}
    </ul>
  );
}

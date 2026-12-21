import { NextResponse } from "next/server";

const REVALIDATE = 300;
const ALLOWED = new Set(["ykapf/GTAV-Radio", "ykapf/The-Big-Hunt-2", "ykapf/diskli"]);

export interface RepoStats {
  repo: string;
  stars: number;
  watchers: number;
  forks: number;
  fetchedAt: string;
}

export async function GET(req: Request) {
  const repo = new URL(req.url).searchParams.get("repo") ?? "";
  if (!ALLOWED.has(repo)) return NextResponse.json({ error: "unknown repo" }, { status: 400 });

  try {
    const res = await fetch(`https://api.github.com/repos/${repo}`, {
      headers: { "User-Agent": "ykapf-portfolio", Accept: "application/vnd.github+json" },
      next: { revalidate: REVALIDATE },
    });
    if (!res.ok) throw new Error(`GitHub responded ${res.status}`);
    const data = await res.json();
    // `watchers_count` is a legacy alias for stars; real watchers are `subscribers_count`.
    const stats: RepoStats = {
      repo,
      stars: data.stargazers_count ?? 0,
      watchers: data.subscribers_count ?? 0,
      forks: data.forks_count ?? 0,
      fetchedAt: new Date().toISOString(),
    };
    return NextResponse.json(stats, {
      headers: { "Cache-Control": `public, s-maxage=${REVALIDATE}, stale-while-revalidate=${REVALIDATE * 6}` },
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 502 });
  }
}

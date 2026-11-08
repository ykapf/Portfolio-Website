"use client";

import { useEffect, useState } from "react";

const DEFAULT_EMBED = "videoseries?list=PLRH7Kv1Vr04TF6cUlx6f-_Vgn3UIVyZFh";
const PLAYER_PARAMS = "loop=1&iv_load_policy=3&controls=1&modestbranding=1&playsinline=1&color=white";
const YOUTUBE_HOSTS = ["www.youtube.com", "youtube.com", "m.youtube.com", "music.youtube.com"];

const embedSrc = (embed: string, autoplay: boolean) =>
  `https://www.youtube.com/embed/${embed}${embed.includes("?") ? "&" : "?"}${PLAYER_PARAMS}${autoplay ? "&autoplay=1" : ""}`;

/** Turns a pasted YouTube video, playlist or short link into the embed path, or explains why it can't. */
function parseYouTube(raw: string): { embed: string } | { error: string } {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { error: "That isn't a link. Paste the full address, starting with https://" };
  }
  if (url.hostname === "youtu.be") {
    const id = url.pathname.slice(1);
    return id ? { embed: id } : { error: "That short link has no video in it." };
  }
  if (!YOUTUBE_HOSTS.includes(url.hostname)) return { error: "Only YouTube links work here." };
  const v = url.searchParams.get("v") ?? url.pathname.match(/^\/(?:shorts|live|embed)\/([\w-]+)/)?.[1] ?? null;
  const list = url.searchParams.get("list");
  if (v && list) return { embed: `${v}?list=${list}` };
  if (v) return { embed: v };
  if (list) return { embed: `videoseries?list=${list}` };
  return { error: "That link has no video or playlist in it." };
}

const buttonClass =
  "custom-cursor-clickable inline-flex items-center justify-center border border-[#f5f0e6] px-5 py-3 text-sm uppercase tracking-[0.15em] text-[#f5f0e6] transition-colors duration-200 hover:bg-[#f5f0e6] hover:text-black focus-visible:bg-[#f5f0e6] focus-visible:text-black focus-visible:outline-none disabled:pointer-events-none disabled:opacity-40";

/** Introduces the Media project and plays any YouTube video or playlist inline, without ads. */
export default function MediaShowcase({ id = "media" }: { id?: string }) {
  const [src, setSrc] = useState(() => embedSrc(DEFAULT_EMBED, false));
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isDefault, setIsDefault] = useState(true);

  const load = (value: string) => {
    if (!value.trim()) return;
    const result = parseYouTube(value);
    if ("error" in result) return setError(result.error);
    setError(null);
    setIsDefault(false);
    setSrc(embedSrc(result.embed, true));
  };

  useEffect(() => {
    if (!input.trim()) return setError(null);
    const timer = setTimeout(() => load(input), 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input]);

  const reset = () => {
    setInput("");
    setError(null);
    setIsDefault(true);
    setSrc(embedSrc(DEFAULT_EMBED, false));
  };

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="relative z-10 w-full bg-black text-[#f5f0e6]">
      <div className="grid gap-12 border-t border-[#f5f0e6]/20 px-6 py-24 md:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:px-24">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">Project — Media</p>
          <h2 id={`${id}-title`} className="headlineFont mt-4 text-6xl leading-[0.95] md:text-7xl">
            Media
          </h2>
          <div className="mt-8 max-w-[38rem] space-y-4 text-lg font-light leading-relaxed text-[#f5f0e6]/80">
            <p>
              A distraction-free YouTube viewer. Paste a video or playlist link and it plays in a clean embedded player, without the ads,
              recommendations and comments around it.
            </p>
            <p>It understands normal video links, playlists, short youtu.be links and Shorts, and a video inside a playlist keeps the playlist queued.</p>
            <p>Try it here: paste a link into the box and it loads on its own after a second, or press Enter.</p>
          </div>
          <ul className="mt-8 flex flex-wrap gap-2 text-xs uppercase tracking-[0.2em] text-[#f5f0e6]/60" aria-label="Built with">
            {["Next.js", "React", "TypeScript", "Tailwind CSS", "YouTube Embed"].map((t) => (
              <li key={t} className="border border-[#f5f0e6]/25 px-3 py-1">
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div className="mb-6 flex items-baseline justify-between gap-4 border-b border-[#f5f0e6]/20 pb-4">
            <h3 className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">Player</h3>
            <p className="text-xs uppercase tracking-[0.2em] text-[#f5f0e6]/40">{isDefault ? "Default playlist" : "Your link"}</p>
          </div>
          <div className="aspect-video w-full border border-[#f5f0e6]/25 bg-[#0d0d0d]">
            <iframe
              key={src}
              title="Media player"
              className="h-full w-full border-0"
              src={src}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              loading="lazy"
            />
          </div>

          <label htmlFor={`${id}-url`} className="mt-8 block text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">
            YouTube video or playlist link
          </label>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row">
            <input
              id={`${id}-url`}
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={input}
              placeholder="https://www.youtube.com/watch?v=…"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-url-error` : undefined}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") load(input);
              }}
              onFocus={(e) => e.currentTarget.select()}
              className={`custom-cursor-clickable min-w-0 flex-1 rounded-none border bg-black px-4 py-3 text-base text-[#f5f0e6] outline-none transition-colors duration-200 placeholder:text-[#f5f0e6]/35 focus:border-[#f5f0e6] ${
                error ? "border-[#ff4d4d]" : "border-[#f5f0e6]/40"
              }`}
            />
            <button type="button" className={buttonClass} onClick={() => load(input)} disabled={!input.trim()}>
              Play
            </button>
            <button type="button" className={buttonClass} onClick={reset} disabled={isDefault && !input}>
              Reset
            </button>
          </div>
          <p id={`${id}-url-error`} role={error ? "alert" : undefined} className="mt-2 min-h-[1.25rem] text-sm text-[#ff6b6b]">
            {error ?? ""}
          </p>
        </div>
      </div>
    </section>
  );
}

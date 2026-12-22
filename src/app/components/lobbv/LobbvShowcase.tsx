import Image from "next/image";

const SITE_URL = "https://www.lobbv.com";

const GAMES = ["Spy Words", "Sketchy", "Pinpoint", "Five Letters", "Imposter", "Battleships"];

const linkClass =
  "custom-cursor-clickable inline-flex items-center gap-2 border border-[#f5f0e6] px-5 py-3 uppercase tracking-[0.15em] text-[#f5f0e6] transition-colors duration-200 hover:bg-[#f5f0e6] hover:text-black focus-visible:bg-[#f5f0e6] focus-visible:text-black focus-visible:outline-none";

/** Shows off lobbv, the party games site. */
export default function LobbvShowcase({ id = "lobbv" }: { id?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="relative z-10 w-full bg-black text-[#f5f0e6]">
      <div className="grid gap-12 px-6 py-24 md:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:px-24">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">Project / Party games</p>
          <h2 id={`${id}-title`} className="headlineFont mt-4 text-6xl leading-[0.95] md:text-7xl">
            lobbv
          </h2>
          <div className="mt-8 max-w-[38rem] space-y-4 text-lg font-light leading-relaxed text-[#f5f0e6]/80">
            <p>Party games to play with your mates in the browser. Make a room, send the link, play. No downloads.</p>
            <p className="text-base text-[#f5f0e6]/60">Constantly being worked on: new games and updates land all the time.</p>
          </div>
          <ul className="mt-8 flex flex-wrap gap-2 text-xs uppercase tracking-[0.2em] text-[#f5f0e6]/60" aria-label="Built with">
            {["Next.js", "TypeScript", "Tailwind CSS", "Cloudflare", "Real-time rooms"].map((t) => (
              <li key={t} className="border border-[#f5f0e6]/25 px-3 py-1">
                {t}
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-wrap gap-4 text-sm">
            <a className={linkClass} href={SITE_URL} target="_blank" rel="noopener noreferrer">
              Play on lobbv.com ↗
            </a>
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#f5f0e6]/40">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#ffd23d]" aria-hidden="true" />
            Work in progress
          </p>
        </div>

        <div>
          <div className="mb-6 border-b border-[#f5f0e6]/20 pb-4">
            <h3 className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">Games so far</h3>
          </div>
          <a href={SITE_URL} target="_blank" rel="noopener noreferrer" className="custom-cursor-clickable block">
            <Image
              src="/projects/lobbv/share.png"
              alt="lobbv: party games to play with friends in the browser"
              width={1200}
              height={630}
              sizes="(min-width: 1024px) 58vw, 100vw"
              className="block h-auto w-full"
            />
          </a>
          <ul className="mt-8 grid grid-cols-2 gap-x-8 gap-y-3 text-sm font-light text-[#f5f0e6]/70 sm:grid-cols-3">
            {GAMES.map((g) => (
              <li key={g} className="border-l border-[#f5f0e6]/25 pl-3">
                {g}
              </li>
            ))}
            <li className="border-l border-[#f5f0e6]/25 pl-3 text-[#f5f0e6]/40">More on the way</li>
          </ul>
        </div>
      </div>
    </section>
  );
}

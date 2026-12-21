import Image from "next/image";
import RepoStats from "../RepoStats";

const REPO_SLUG = "ykapf/diskli";
const REPO_URL = `https://github.com/${REPO_SLUG}`;
const SITE_URL = "https://diskli.com";

const FEATURES = [
  "Live treemap of your disk while it scans",
  "Click a folder to open it, double-click to zoom in",
  "Highlight video, images, audio, installers and code",
  "Show in Finder or move to Bin with a right-click",
  "About 835,000 files in 25 seconds",
  "Runs entirely on your Mac, nothing uploaded",
];

const linkClass =
  "custom-cursor-clickable inline-flex items-center gap-2 border border-[#f5f0e6] px-5 py-3 uppercase tracking-[0.15em] text-[#f5f0e6] transition-colors duration-200 hover:bg-[#f5f0e6] hover:text-black focus-visible:bg-[#f5f0e6] focus-visible:text-black focus-visible:outline-none";

/** Shows off Diskli, a native macOS app that maps what's taking up disk space. */
export default function DiskliShowcase({ id = "diskli" }: { id?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="relative z-10 w-full bg-black text-[#f5f0e6]">
      <div className="grid gap-12 px-6 py-24 md:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 lg:px-24">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <p className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">Project / macOS app</p>
          <div className="mt-4 flex items-center gap-4">
            <Image src="/projects/diskli/icon.png" alt="" width={72} height={72} className="h-14 w-14 md:h-[72px] md:w-[72px]" />
            <h2 id={`${id}-title`} className="headlineFont text-6xl leading-[0.95] md:text-7xl">
              Diskli
            </h2>
          </div>
          <div className="mt-8 max-w-[38rem] text-lg font-light leading-relaxed text-[#f5f0e6]/80">
            <p>See what’s filling your Mac. Diskli maps your disk as coloured blocks, live while it scans.</p>
          </div>
          <ul className="mt-8 flex flex-wrap gap-2 text-xs uppercase tracking-[0.2em] text-[#f5f0e6]/60" aria-label="Built with">
            {["Swift", "AppKit", "SwiftUI", "macOS 14+", "Apple silicon"].map((t) => (
              <li key={t} className="border border-[#f5f0e6]/25 px-3 py-1">
                {t}
              </li>
            ))}
          </ul>
          <RepoStats slug={REPO_SLUG} />
          <div className="mt-10 flex flex-wrap gap-4 text-sm">
            <a className={linkClass} href={SITE_URL} target="_blank" rel="noopener noreferrer">
              Visit diskli.com ↗
            </a>
            <a className={linkClass} href={REPO_URL} target="_blank" rel="noopener noreferrer">
              View on GitHub ↗
            </a>
          </div>
          <p className="mt-4 text-xs uppercase tracking-[0.2em] text-[#f5f0e6]/40">Download coming soon</p>
        </div>

        <div>
          <div className="mb-6 border-b border-[#f5f0e6]/20 pb-4">
            <h3 className="text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/50">The map</h3>
          </div>
          <Image
            src="/projects/diskli/map-dark.jpg"
            alt="Diskli's treemap of a macOS system folder: big orange blocks for disk images, smaller blue blocks for frameworks and fonts"
            width={2400}
            height={1350}
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="block h-auto w-full"
          />
          <ul className="mt-8 grid gap-x-8 gap-y-3 text-sm font-light text-[#f5f0e6]/70 sm:grid-cols-2">
            {FEATURES.map((f) => (
              <li key={f} className="border-l border-[#f5f0e6]/25 pl-3">
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

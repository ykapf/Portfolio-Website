"use client";

import Link from "next/link";

// Profile links shown in the footer sitemap.
const GITHUB_URL = "https://github.com/ykapf";
const LINKEDIN_URL = "https://www.linkedin.com/in/yusuf-deniz-k-523a741b7/";
const SUPPORT_URL = "https://buymeacoffee.com/ykapf";

const SITEMAP: { heading: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  {
    heading: "Projects",
    links: [
      { label: "Media", href: "/#media" },
      { label: "GTA Radio", href: "/#gta-radio" },
      { label: "Diskli", href: "/#diskli" },
      { label: "lobbv", href: "/#lobbv" },
      // { label: "The Big Hunt 2", href: "/#big-hunt-2" },
    ],
  },
  {
    heading: "Elsewhere",
    links: [
      { label: "GitHub", href: GITHUB_URL, external: true },
      { label: "LinkedIn", href: LINKEDIN_URL, external: true },
      { label: "Buy me a coffee", href: SUPPORT_URL, external: true },
    ],
  },
];

const linkClass = "custom-cursor-clickable text-[#f5f0e6]/70 transition-colors duration-150 hover:text-[#f5f0e6] hover:underline";

export default function SiteFooter() {
  return (
    <footer className="relative z-10 w-full bg-black pt-32 text-[#f5f0e6] md:pt-40">
      <div data-radio-stop className="border-t border-[#f5f0e6]/20 px-6 pt-16 md:px-12 lg:px-24">
        <div className="grid grid-cols-2 gap-x-8 gap-y-12 md:grid-cols-4">
          <div className="col-span-2">
            <p className="headlineFont text-6xl leading-none md:text-7xl">YKAPF</p>
            <p className="mt-4 max-w-[16rem] text-sm font-light uppercase tracking-[0.2em] text-[#f5f0e6]/50">
              Yusuf Kaplan - London, England
            </p>
          </div>
          {SITEMAP.map(({ heading, links }) => (
            <nav key={heading} aria-label={heading}>
              <h2 className="mb-5 text-xs uppercase tracking-[0.3em] text-[#f5f0e6]/40">{heading}</h2>
              <ul className="space-y-3 text-lg font-light uppercase">
                {links.map(({ label, href, external }) => (
                  <li key={label}>
                    {external ? (
                      <a className={linkClass} href={href} target="_blank" rel="noopener noreferrer">
                        {label} ↗
                      </a>
                    ) : (
                      <Link className={linkClass} href={href}>
                        {label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-16 flex flex-col gap-4 border-t border-[#f5f0e6]/10 py-8 text-xs uppercase tracking-[0.2em] text-[#f5f0e6]/40 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Yusuf Kaplan</p>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            className="custom-cursor-clickable self-start uppercase tracking-[0.2em] transition-colors duration-150 hover:text-[#f5f0e6] md:self-auto"
          >
            Back to the start ↑
          </button>
        </div>
      </div>
      <div aria-hidden="true" className="radio-clearance" />
    </footer>
  );
}

/** Slim black bar under the vending machine, the same size as the time bar above it. */
export default function PortfolioFooter() {
  return (
    <nav className="flex h-auto w-full flex-row items-center justify-between py-[50px] text-xl font-light md:text-3xl" aria-label="Portfolio">
      <div className="w-1/2 text-center uppercase text-[#f5f0e6] md:w-1/4">
        Fresh projects
        <br />
        Restocked often
      </div>
      <a className="custom-cursor-clickable w-1/2 text-center uppercase text-[#f5f0e6] hover:underline md:w-1/4" href="#pixel-desktop">
        Scroll ↓
      </a>
    </nav>
  );
}

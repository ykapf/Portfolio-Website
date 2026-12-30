import Footer from "./components/Footer";
import IntroLoader from "./components/IntroLoader";
import KaplanShowcase from "./components/kaplan/KaplanShowcase";
import MediaShowcase from "./components/media/MediaShowcase";
import PixelDesktop from "./components/pixel-desktop/PixelDesktop";
import PixelHero from "./components/PixelHero";
// Hidden for now; add back with <BigHuntShowcase id="big-hunt-2" /> below.
// import BigHuntShowcase from "./components/bighunt/BigHuntShowcase";
import DiskliShowcase from "./components/diskli/DiskliShowcase";
import LobbvShowcase from "./components/lobbv/LobbvShowcase";
import FloatingRadio, { type PixelSection } from "./components/radio/FloatingRadio";
import RadioShowcase from "./components/radio/RadioShowcase";
import SiteFooter from "./components/SiteFooter";
import SmoothHashLinks from "./components/SmoothHashLinks";
import SupportToast from "./components/SupportToast";
import PortfolioFooter from "./components/vending/PortfolioFooter";
import PortfolioReveal from "./components/vending/PortfolioReveal";

const PIXEL_SECTIONS: PixelSection[] = [
  { id: "pixel-hero", skin: "neon" },
  { id: "vending", skin: "station" },
  { id: "pixel-desktop", skin: "win95" },
];

export default function Home() {
  return (
    <>
      {/* Full-screen intro — pixel remake of outrun scene */}
      <IntroLoader />
      <SmoothHashLinks />
      <PixelHero />
      <FloatingRadio sections={PIXEL_SECTIONS} />
      <SupportToast />

      <div className="relative flex flex-col min-h-screen  text-[#f5f0e6]">
        {/* Vertical Grid Background */}
        <div className="pointer-events-none absolute inset-0 grid grid-cols-2 md:grid-cols-4 h-full w-full border-l border-r border-gray-300 opacity-30 z-0">
          {/* Adding borders to create vertical grid outlines */}
          <div className="border-r border-gray-300" />
          <div className="border-r border-gray-300" />
          <div className="border-r border-gray-300" />
          {/* Last column doesn't need a right border */}
        </div>

        {/* Main Content */}
        <div className="relative z-10">
          <Footer />
          {/* Hero Section */}
          <PortfolioReveal />
          <PortfolioFooter />
        </div>
      </div>
      <PixelDesktop id="pixel-desktop" />
      <RadioShowcase id="gta-radio" />
      <DiskliShowcase id="diskli" />
      {/* <BigHuntShowcase id="big-hunt-2" /> */}
      <MediaShowcase id="media" />
      <LobbvShowcase id="lobbv" />
      <KaplanShowcase id="kaplan-construction" />
      <SiteFooter />
    </>
  );
}

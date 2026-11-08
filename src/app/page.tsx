import Footer from "./components/Footer";
import IntroLoader from "./components/IntroLoader";
import KaplanShowcase from "./components/kaplan/KaplanShowcase";
import MediaShowcase from "./components/media/MediaShowcase";
import PixelDesktop from "./components/pixel-desktop/PixelDesktop";
import PixelHero from "./components/PixelHero";
import FloatingRadio, { type PixelSection } from "./components/radio/FloatingRadio";
import RadioShowcase from "./components/radio/RadioShowcase";
import SiteFooter from "./components/SiteFooter";
import SmoothHashLinks from "./components/SmoothHashLinks";

const PIXEL_SECTIONS: PixelSection[] = [
  { id: "pixel-hero", skin: "neon" },
  { id: "pixel-desktop", skin: "win95" },
];

export default function Home() {
  const links = [
    {
      href: "#media",
      title: "Media",
      description: "Watch Youtube videos without ads.",
    },
    {
      href: "#gta-radio",
      title: "GTA V Radio",
      description: "Listen to GTA V radio stations online.",
    },
    {
      href: "#kaplan-construction",
      title: "Kaplan Construction",
      description: "Website for a London construction company.",
    },
  ];

  return (
    <>
      {/* Full-screen intro — pixel remake of outrun scene */}
      <IntroLoader />
      <SmoothHashLinks />
      <PixelHero />
      <FloatingRadio sections={PIXEL_SECTIONS} />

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
          <div className="flex flex-col items-center justify-center min-h-[70vh] text-center headlineFont capitalize ">
            <div className="text-[15vw] -rotate-90 md:text-[8vw] md:rotate-0  mb-4 ">Portfolio</div>
          </div>

          {/* Projects Section */}
          <div
            id="projects"
            className="w-full grid grid-cols-1 lg:grid-cols-2 gap-12 px-6 md:px-24 lg:px-32 py-24     
            col-span-4 lg:col-span-2 lg:col-start-2    text-center items-stretch justify-center uppercase text-[25px]   text-[#f5f0e6]      
        "
          >
            {links.map(({ href, title, description }, index) => (
              <div
                key={index}
                className="group p-6 border border-[#f5f0e6]   custom-cursor-clickable outline pb-[10px] hover:bg-[#f5f0e6]  hover:text-black font-light  transition ease-in-out duration-200 delay-50"
              >
                <a href={href} className={`custom-cursor-clickable     `}>
                  <h2 className="custom-cursor-clickable ">
                    {title}
                    <span className="custom-cursor-clickable  ">-&gt;</span>
                  </h2>
                  <p className="custom-cursor-clickable  font-medium text-xl pt-4">{description}</p>
                </a>
              </div>
            ))}
          </div>
        </div>
      </div>
      <PixelDesktop id="pixel-desktop" />
      <RadioShowcase id="gta-radio" />
      <MediaShowcase id="media" />
      <KaplanShowcase id="kaplan-construction" />
      <SiteFooter />
    </>
  );
}

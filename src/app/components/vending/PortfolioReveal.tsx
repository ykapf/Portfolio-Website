"use client";

import { useState } from "react";
import VendingMachine from "./VendingMachine";

/**
 * The portfolio section: "Portfolio" over the clouds, which part on their own
 * when the section scrolls into view to fly in to the vending machine.
 */
export default function PortfolioReveal() {
  const [flying, setFlying] = useState(false);

  return (
    <div className="relative h-[100svh] w-full">
      <VendingMachine id="vending" onStart={() => setFlying(true)} />
      <h2
        aria-hidden={flying}
        className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center text-center headlineFont capitalize text-[#ffcd28] transition-opacity duration-500 ${
          flying ? "opacity-0" : "opacity-100"
        }`}
        style={{ textShadow: "0.06em 0.06em 0 #c81818" }}
      >
        <span className="mb-4 text-[15vw] -rotate-90 md:rotate-0 md:text-[8vw]">Portfolio</span>
      </h2>
    </div>
  );
}

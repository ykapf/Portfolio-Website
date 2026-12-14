"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ITEMS } from "./items";
import { createVending } from "./scene";

/** Roughly how many native pixels span the longer screen edge, matching the racer and the desktop. */
const TARGET_SPAN = 480;
const FPS = 30;
/** How long "Portfolio" sits on the clouds before the fly-in starts. */
const HOLD_MS = 5000;

/** Pixel vending machine at a train station; fills its parent and flies in through the clouds once it scrolls into view. */
export default function VendingMachine({ id = "vending", onStart }: { id?: string; onStart?: () => void }) {
  const sectionRef = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null);
  const onStartRef = useRef(onStart);
  onStartRef.current = onStart;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgRef = useRef<HTMLCanvasElement>(null);
  const router = useRouter();

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    const raf0 = requestAnimationFrame(() => setShown(true));
    const vm = createVending(canvas, {
      open: (href) => {
        if (href.startsWith("#")) {
          document.getElementById(href.slice(1))?.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth", block: "start" });
        } else if (href.startsWith("/")) {
          router.push(href);
        } else {
          // The click's permission to open a tab can lapse during the animation (Safari); if the tab
          // is blocked, offer a button so it still opens in a new tab rather than replacing this one.
          const win = window.open(href, "_blank");
          if (win) win.opener = null;
          else setBlocked(href);
        }
      },
    }, { skipIntro: reduceMotion.matches, bg: bgRef.current ?? undefined });
    if (!vm) return;

    let W = 0;
    let H = 0;
    let clock = 0;
    let raf = 0;
    let last = 0;
    let lastDraw = 0;
    let running = false;
    let onScreen = false;
    let started = false;
    let holdTimer = 0;

    const fit = () => {
      const { width, height } = section.getBoundingClientRect();
      if (!width || !height) return;
      const p = Math.max(2, Math.round(Math.max(width, height) / TARGET_SPAN));
      W = Math.ceil(width / p);
      H = Math.ceil(height / p);
      vm.resize(W, H, p);
      vm.render(clock);
    };

    const tick = (now: number) => {
      clock += Math.min(0.1, (now - last) / 1000);
      last = now;
      const fps = reduceMotion.matches ? 6 : FPS;
      if (now - lastDraw >= 1000 / fps - 1) {
        lastDraw = now;
        vm.render(clock);
      }
      raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      const shouldRun = onScreen && !document.hidden;
      if (shouldRun && !running) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(tick);
      } else if (!shouldRun && running) {
        running = false;
        cancelAnimationFrame(raf);
      }
    };

    const toNative = (e: { clientX: number; clientY: number }): [number, number] => {
      const r = canvas.getBoundingClientRect();
      return [Math.floor(((e.clientX - r.left) / r.width) * W), Math.floor(((e.clientY - r.top) / r.height) * H)];
    };
    const poke = () => vm.poke();
    const move = (e: PointerEvent) => {
      vm.poke();
      const [x, y] = toNative(e);
      vm.hover(x, y);
      if (!document.documentElement.classList.contains("custom-cursor-on")) {
        canvas.style.cursor = vm.clickable(x, y) ? "pointer" : "default";
      }
    };
    const leave = () => vm.leave();
    const click = (e: MouseEvent) => {
      const [x, y] = toNative(e);
      vm.click(x, y);
    };

    const ro = new ResizeObserver(fit);
    ro.observe(section);
    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        // Mostly on screen: fly in through the clouds.
        if (entry.intersectionRatio >= 0.6 && !started) {
          started = true;
          vm.hold();
          // Hold on the clouds and the title for a moment before flying in.
          holdTimer = window.setTimeout(
            () => {
              vm.start();
              onStartRef.current?.();
            },
            reduceMotion.matches ? 0 : HOLD_MS,
          );
        }
        sync();
      },
      { threshold: [0, 0.6] },
    );
    io.observe(section);
    fit();

    window.addEventListener("pointerdown", poke, { passive: true });
    window.addEventListener("wheel", poke, { passive: true });
    window.addEventListener("keydown", poke);
    window.addEventListener("touchstart", poke, { passive: true });
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("click", click);
    document.addEventListener("visibilitychange", sync);

    return () => {
      window.clearTimeout(holdTimer);
      cancelAnimationFrame(raf0);
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointerdown", poke);
      window.removeEventListener("wheel", poke);
      window.removeEventListener("keydown", poke);
      window.removeEventListener("touchstart", poke);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("click", click);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [router]);

  return (
    <section ref={sectionRef} id={id} aria-label="Projects vending machine" className={`absolute inset-0 overflow-hidden bg-white transition-opacity duration-700 ${shown ? "opacity-100" : "opacity-0"}`}>
      <canvas ref={bgRef} className="absolute inset-0 h-full w-full select-none" style={{ imageRendering: "pixelated" }} aria-hidden="true" />
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full touch-pan-y select-none"
        style={{ imageRendering: "pixelated" }}
        aria-hidden="true"
      />
      {blocked && (
        <a
          href={blocked}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => setBlocked(null)}
          className="custom-cursor-clickable absolute bottom-[12%] left-1/2 z-20 -translate-x-1/2 border-2 border-[#14161a] bg-[#ffcd28] px-5 py-3 text-sm uppercase tracking-[0.2em] text-[#14161a] shadow-[4px_4px_0_#c81818]"
        >
          Open {new URL(blocked).hostname.replace(/^www\./, "")} ↗
        </a>
      )}
      <nav className="sr-only" aria-label="Projects">
        {ITEMS.filter((i) => i.href).map((i) => (
          <a key={i.code} href={i.href} {...(i.href?.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
            {i.name}
          </a>
        ))}
      </nav>
    </section>
  );
}

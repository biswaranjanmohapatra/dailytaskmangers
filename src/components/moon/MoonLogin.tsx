import "@fontsource/michroma/400.css";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { APP_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { useMotion } from "../three/motion";
import { clamp, easeOut, lerp, range } from "./math";

/**
 * The sign-in page: six picture layers of an Earthrise, each moved at its own rate.
 * Based on the "Earthrise" section of the SELENE template by Scrolltide, with these differences:
 * the dust clears by itself, so that nobody has to scroll before signing in; the page scrolls
 * natively; and frames are drawn only while something moves.
 *
 *   0.00 - 0.18  a veil of dust drifts off
 *   0.04 - 0.50  the Earth climbs out from behind the horizon
 *   0.28 - 0.62  the crater closes in, the astronaut and the ground rise
 */
const LAYERS = ["sky", "earth", "moonscape", "frame", "astronaut", "ground"] as const;
type Layer = (typeof LAYERS)[number];

const INTRO_MS = 4200;
/** Pictures that take longer than this are shown as they come in. */
const WAIT_MS = 2500;
/** What the intro plays; scrolling adds the rest. */
const REST = 0.36;
const END = 0.68;
/** How many pixels a layer follows the mouse; the layers are a little larger to hide their edges. */
const FOLLOW: Record<Layer, number> = {
  sky: 3,
  earth: 6,
  moonscape: 10,
  frame: 15,
  astronaut: 17,
  ground: 17,
};
const SPARE = 1.03;

const saveData = () =>
  !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;

export function MoonLogin({
  title,
  intro,
  children,
  footer,
}: {
  title: string;
  intro: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const motion = useMotion();
  const root = useRef<HTMLDivElement>(null);
  const layers = useRef<Partial<Record<Layer, HTMLDivElement>>>({});
  const veil = useRef<HTMLDivElement>(null);
  const dust = useRef<HTMLCanvasElement>(null);
  const name = useRef<HTMLDivElement>(null);
  const readout = useRef<HTMLDivElement>(null);
  const height = useRef<HTMLSpanElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const panel = useRef<HTMLElement>(null);
  /** Phones: the form has been scrolled away, so a button leads back to it. */
  const [away, setAway] = useState(false);
  /** The pictures are asked for after the form is there, and not at all with data saver. */
  const [pictures, setPictures] = useState(false);
  useEffect(() => setPictures(!saveData()), []);

  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setAway(!e!.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const canvas = dust.current;
    const page = root.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !page || !ctx || !pictures) return;

    let seed = 11;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const motes = Array.from({ length: 90 }, () => ({
      x: rand(),
      y: rand(),
      r: 0.4 + rand() * 1.6,
      speed: 0.3 + rand(),
      alpha: 0.2 + rand() * 0.6,
    }));

    let [frame, last, started, scrolled] = [0, 0, 0, 0];
    const mouse = { x: 0, y: 0, toX: 0, toY: 0 };

    const place = (layer: Layer, y: number, scale = 1, opacity = 1) => {
      const el = layers.current[layer];
      if (!el) return;
      const by = FOLLOW[layer];
      el.style.transform = `translate3d(${-mouse.x * by}px, calc(${y}svh + ${-mouse.y * by}px), 0) scale(${scale * SPARE})`;
      el.style.opacity = String(opacity);
    };

    const draw = (p: number, dt: number) => {
      const haze = 1 - range(p, 0, 0.18);
      veil.current!.style.opacity = String(haze);
      veil.current!.style.transform = `translate3d(0, ${-(1 - haze) * 24}vh, 0) scale(${1 + (1 - haze) * 0.25})`;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      const [w, h] = [canvas.clientWidth, canvas.clientHeight];
      if (haze > 0) {
        if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
          canvas.width = Math.round(w * ratio);
          canvas.height = Math.round(h * ratio);
        }
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      }
      ctx.clearRect(0, 0, w, h);
      if (haze > 0) {
        ctx.fillStyle = "#dfe6f2";
        for (const m of motes) {
          m.x = (m.x + 0.02 * m.speed * dt) % 1;
          m.y = (m.y - 0.012 * m.speed * dt + 1) % 1;
          ctx.globalAlpha = m.alpha * haze;
          ctx.beginPath();
          ctx.arc(m.x * w, (m.y - p * 0.6) * h, m.r * (1 + p * 4), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Far to near, each faster than the one behind it.
      const settle = easeOut(range(p, 0, 0.5));
      const rise = easeOut(range(p, 0.04, 0.5));
      const rim = easeOut(range(p, 0.28, 0.58));
      const up = easeOut(range(p, 0.36, 0.62));
      place("sky", lerp(0, -6, p), lerp(1.14, 1, settle));
      place("earth", lerp(34, 0, rise), lerp(0.92, 1, rise));
      place("moonscape", lerp(9, 0, settle));
      place("frame", 0, lerp(1.6, 1, rim), rim);
      place("astronaut", lerp(28, 0, up), 1, clamp(up * 2));
      place("ground", lerp(36, 0, easeOut(range(p, 0.34, 0.6))));

      // The name closes in, then makes room for the crater.
      const shown = easeOut(range(p, 0.08, 0.24));
      const style = name.current!.style;
      style.opacity = String(shown * (1 - range(p, 0.44, 0.54)));
      style.letterSpacing = `${lerp(0.5, 0.16, shown)}em`;
      style.transform = `translate3d(0, ${-p * 6}vh, 0)`;
      readout.current!.style.opacity = String(range(p, 0.1, 0.2));
      if (hint.current) hint.current.style.opacity = String(1 - range(p, 0.5, 0.6));
      height.current!.textContent = `${(rise * 12.4).toFixed(1)}°`;
    };

    if (!motion) {
      draw(REST, 0);
      return;
    }

    const goal = () => {
      const { top, height: tall } = page.getBoundingClientRect();
      return clamp(-top / Math.max(1, tall - innerHeight));
    };
    const tick = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
      last = now;
      const t = started ? clamp((now - started) / INTRO_MS) : 0;
      const near = 1 - Math.exp(-dt * 9);
      const to = goal();
      scrolled += (to - scrolled) * near;
      mouse.x += (mouse.toX - mouse.x) * near * 0.6;
      mouse.y += (mouse.toY - mouse.y) * near * 0.6;
      const still =
        Math.abs(to - scrolled) < 0.0005 &&
        Math.abs(mouse.toX - mouse.x) + Math.abs(mouse.toY - mouse.y) < 0.004;
      if (still) scrolled = to;
      draw(easeOut(t) * REST + scrolled * (END - REST), dt);
      frame = t < 1 || !still ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    const start = () => (started ||= performance.now());
    const follow = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouse.toX = (e.clientX / innerWidth) * 2 - 1;
      mouse.toY = (e.clientY / innerHeight) * 2 - 1;
      wake();
    };

    const waiting = setTimeout(start, WAIT_MS);
    void Promise.allSettled([...page.querySelectorAll("img")].map((img) => img.decode())).then(
      start,
    );
    wake();
    addEventListener("scroll", wake, { passive: true });
    addEventListener("resize", wake);
    addEventListener("pointermove", follow, { passive: true });
    return () => {
      clearTimeout(waiting);
      cancelAnimationFrame(frame);
      removeEventListener("scroll", wake);
      removeEventListener("resize", wake);
      removeEventListener("pointermove", follow);
    };
  }, [motion, pictures]);

  const layer = (id: Layer) => (
    <div
      key={id}
      ref={(el) => {
        if (el) layers.current[id] = el;
      }}
      className="absolute inset-0 will-change-transform"
    >
      {pictures ? (
        <picture>
          <source media="(max-width: 767px)" srcSet={`/moon/m/${id}.webp`} />
          <img
            src={`/moon/d/${id}.webp`}
            alt=""
            className="absolute inset-0 size-full object-cover object-[58%_50%] md:object-center"
          />
        </picture>
      ) : null}
    </div>
  );

  return (
    <div
      ref={root}
      className={cn("grid bg-[#05070c]", motion && pictures ? "min-h-[230svh]" : "min-h-svh")}
    >
      <div
        aria-hidden="true"
        className="sticky top-0 h-svh self-start overflow-hidden [grid-area:1/1]"
      >
        {LAYERS.slice(0, 3).map(layer)}
        <div
          ref={name}
          className="absolute inset-x-0 top-[13%] text-center font-['Michroma'] text-[6.4vw] leading-none text-white uppercase lg:top-[6%] lg:left-[28rem] lg:text-[4.4vw]"
          style={{ opacity: 0 }}
        >
          {APP_NAME}
        </div>
        {LAYERS.slice(3).map(layer)}
        <div
          ref={veil}
          className="absolute -inset-[30%]"
          style={{
            background:
              "radial-gradient(60% 50% at 30% 40%, rgba(170,184,210,0.55), transparent 70%), radial-gradient(50% 60% at 75% 60%, rgba(120,140,180,0.5), transparent 70%), radial-gradient(80% 80% at 50% 50%, rgba(20,26,40,0.85), rgba(5,7,12,0.95))",
          }}
        />
        <canvas ref={dust} className="absolute inset-0 size-full" />
        <div
          ref={readout}
          className="absolute inset-6 font-mono text-xs text-[#c9ccd3] max-lg:hidden"
          style={{ opacity: 0 }}
        >
          <p className="absolute right-0 bottom-6">
            Earth <span ref={height} className="font-bold text-white" /> above the horizon
          </p>
          {motion && pictures ? (
            <p ref={hint} className="absolute right-0 bottom-0">
              Scroll to land ↓
            </p>
          ) : null}
        </div>
      </div>

      <div className="pointer-events-none relative z-10 flex self-start px-4 pt-[27svh] pb-10 [grid-area:1/1] max-lg:justify-center sm:px-6 lg:sticky lg:top-0 lg:min-h-svh lg:items-center lg:py-8 lg:pl-16">
        <main
          ref={panel}
          className="pointer-events-auto w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 text-gray-900 shadow-2xl sm:p-6 lg:max-w-sm dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <header className="mb-5">
            <p className="flex items-center gap-2 text-[11px] font-bold tracking-wider text-blue-700 uppercase dark:text-blue-400">
              <span
                aria-hidden="true"
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-blue-600 font-mono text-[9px] font-extrabold text-white normal-case"
              >
                {"</>"}
              </span>
              {APP_NAME}
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight">{title}</h1>
            <p className="mt-1.5 text-sm text-gray-600 dark:text-zinc-400">{intro}</p>
          </header>
          {children}
          {footer ? (
            <p className="mt-5 text-center text-xs text-gray-600 dark:text-zinc-400">{footer}</p>
          ) : null}
        </main>
      </div>
      {away ? (
        <button
          type="button"
          className="press fixed top-4 right-4 z-20 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white lg:hidden"
          onClick={() => {
            scrollTo({ top: 0, behavior: motion ? "smooth" : "auto" });
            panel.current?.querySelector("input")?.focus({ preventScroll: true });
          }}
        >
          {title}
        </button>
      ) : null}
    </div>
  );
}

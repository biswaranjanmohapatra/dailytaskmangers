import { Maximize2, Pause, Play, X } from "lucide-react";
import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";
import { setMotion, support3d, useMotion } from "./motion";

export type SceneProps<Data> = {
  data: Data;
  playing: boolean;
  /** Full screen: the camera may circle, tilt and zoom. */
  free: boolean;
  active: string | null;
  onActive: (id: string | null) => void;
  /** First picture drawn: the still drawing behind it can go. */
  onReady: () => void;
  /** WebGL is missing or was lost: the still drawing comes back. */
  onFail: () => void;
  /** The device cannot keep up with the idle motion. */
  onTired: () => void;
};

/** The 3D code failed to load (offline, for example): the still drawing is enough. */
class Quiet extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  override componentDidCatch() {
    this.props.onFail();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

const control =
  "press inline-flex h-9 min-w-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-2.5 text-xs font-bold text-gray-700 shadow-xs hover:bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700";

/** The page stands still behind the full-screen view, which keeps the focus until it is closed. */
function useFullScreen(open: boolean, close: () => void) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    box.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key !== "Tab" || !box.current) return;
      const stops = [
        ...box.current.querySelectorAll<HTMLElement>("button:not(:disabled), input, a[href]"),
      ];
      const [first, last] = [stops[0], stops.at(-1)];
      const at = document.activeElement;
      if (e.shiftKey && (at === first || at === box.current)) last?.focus();
      else if (!e.shiftKey && at === last) first?.focus();
      else return;
      e.preventDefault();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = overflow;
      before?.focus();
    };
  }, [open, close]);
  return box;
}

/**
 * A 3D scene and everything around it: a still drawing until the scene is ready, the buttons for
 * pause and full screen, and the fallbacks. The scene's code is fetched when the browser is idle, so the page's own
 * content always comes first. The scene is decorative for screen readers: what it shows is written
 * next to it.
 */
export function Stage3D<Data>({
  scene: Scene,
  data,
  still,
  active = null,
  onActive,
  className,
  title,
  children,
}: {
  /** A `lazy` component. */
  scene: ComponentType<SceneProps<Data>>;
  data: Data;
  still: ReactNode;
  active?: string | null;
  onActive?: (id: string | null) => void;
  /** Sets the height of the picture. */
  className?: string;
  /** Heading of the full-screen view. */
  title: string;
  /** Stands below the picture, in the full-screen view too. */
  children?: ReactNode;
}) {
  const [mode, setMode] = useState<"still" | "offer" | "loading" | "3d">("still");
  const wanted = useMotion();
  const [tired, setTired] = useState(false);
  const playing = wanted && !tired;
  const toggle = () => {
    setTired(false);
    setMotion(!playing);
  };
  useEffect(() => {
    const start = () => {
      const level = support3d();
      setMode(level === "good" ? "loading" : level === "weak" ? "offer" : "still");
    };
    if (!("requestIdleCallback" in window)) {
      const timer = setTimeout(start, 300);
      return () => clearTimeout(timer);
    }
    const id = requestIdleCallback(start, { timeout: 1500 });
    return () => cancelIdleCallback(id);
  }, []);
  const ready = useCallback(() => setMode("3d"), []);
  const fail = useCallback(() => setMode("still"), []);
  const rest = useCallback(() => setTired(true), []);
  const none = useCallback(() => {}, []);
  const [open, setOpen] = useState(false);
  const full = open && mode === "3d";
  const close = useCallback(() => setOpen(false), []);
  const box = useFullScreen(full, close);

  return (
    <div
      ref={box}
      data-scene={mode}
      {...(full ? { role: "dialog", "aria-modal": true, "aria-label": title, tabIndex: -1 } : {})}
      className={cn(
        full
          ? "fixed inset-0 z-50 flex flex-col bg-white outline-none dark:bg-zinc-900"
          : "relative",
      )}
    >
      {full ? (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 p-4 pr-40 sm:p-6">
          <p className="text-xl font-bold tracking-tight text-gray-900 sm:text-3xl dark:text-white">
            {title}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-zinc-400">
            Drag to look around. Scroll or pinch to zoom.
          </p>
        </div>
      ) : null}
      <div className={cn("relative", full ? "stage-floor min-h-0 flex-1" : className)}>
        {mode !== "3d" ? (
          <div className="absolute inset-0 flex items-center justify-center">{still}</div>
        ) : null}
        {mode === "loading" || mode === "3d" ? (
          <Quiet onFail={fail}>
            <Suspense fallback={null}>
              <div className={cn("absolute inset-0", mode === "3d" && "fade-in")}>
                <Scene
                  data={data}
                  playing={playing}
                  free={full}
                  active={active}
                  onActive={onActive ?? none}
                  onReady={ready}
                  onFail={fail}
                  onTired={rest}
                />
              </div>
            </Suspense>
          </Quiet>
        ) : null}
        <div className="absolute top-3 right-3 z-10 flex gap-1.5 sm:top-4 sm:right-4">
          {mode === "3d" ? (
            <>
              <button type="button" className={control} onClick={toggle}>
                {playing ? (
                  <Pause aria-hidden="true" className="h-3.5 w-3.5" />
                ) : (
                  <Play aria-hidden="true" className="h-3.5 w-3.5" />
                )}
                {playing ? "Pause" : "Play"}
                <span className="sr-only"> 3D motion</span>
              </button>
              <button
                type="button"
                className={control}
                onClick={() => setOpen(!full)}
                aria-label={full ? "Close full screen" : "Show 3D in full screen"}
                title={full ? "Close" : "Full screen"}
              >
                {full ? (
                  <X aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Maximize2 aria-hidden="true" className="h-3.5 w-3.5" />
                )}
              </button>
            </>
          ) : mode === "offer" ? (
            <button type="button" className={control} onClick={() => setMode("loading")}>
              Show in 3D
            </button>
          ) : null}
        </div>
      </div>
      {children}
    </div>
  );
}

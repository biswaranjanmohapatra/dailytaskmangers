import { Pause, Play } from "lucide-react";
import {
  Component,
  Suspense,
  useCallback,
  useEffect,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";
import { setMotion, support3d, useMotion } from "./motion";

export type SceneProps<Data> = {
  data: Data;
  playing: boolean;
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
  "press absolute top-3 right-3 z-10 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-700 shadow-xs hover:bg-gray-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700";

/**
 * A 3D scene and everything around it: a still drawing until the scene is ready, the pause button,
 * and the fallbacks. The scene's code is fetched when the browser is idle, so the page's own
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
}: {
  /** A `lazy` component. */
  scene: ComponentType<SceneProps<Data>>;
  data: Data;
  still: ReactNode;
  active?: string | null;
  onActive?: (id: string | null) => void;
  className?: string;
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

  return (
    <div className={cn("relative", className)} data-scene={mode}>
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
      {mode === "3d" ? (
        <button type="button" className={control} onClick={toggle}>
          {playing ? (
            <Pause aria-hidden="true" className="h-3.5 w-3.5" />
          ) : (
            <Play aria-hidden="true" className="h-3.5 w-3.5" />
          )}
          {playing ? "Pause" : "Play"}
          <span className="sr-only"> 3D motion</span>
        </button>
      ) : mode === "offer" ? (
        <button type="button" className={control} onClick={() => setMode("loading")}>
          Show in 3D
        </button>
      ) : null}
    </div>
  );
}

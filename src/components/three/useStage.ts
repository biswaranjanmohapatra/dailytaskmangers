import { useEffect, useRef, type RefObject } from "react";
import type { Group } from "three";

import { createStage, type Actor, type Stage, type StageOptions } from "./engine";
import type { SceneProps } from "./Stage3D";

/**
 * Keeps a stage alive for as long as `key` stays the same. `build` returns the actor; later changes
 * of the data reach it through the actor's own methods, so they can be animated.
 */
export function useStage<A extends Actor>(
  build: (root: Group) => A,
  key: string,
  options: Omit<StageOptions, "playing">,
  props: Pick<
    SceneProps<unknown>,
    "playing" | "free" | "onActive" | "onReady" | "onFail" | "onTired"
  >,
): { host: RefObject<HTMLDivElement | null>; act: (change: (actor: A) => void) => void } {
  const host = useRef<HTMLDivElement>(null);
  const live = useRef<{ stage: Stage; actor: A } | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const make = useRef(build);
  make.current = build;

  useEffect(() => {
    if (!host.current) return;
    let actor: A | undefined;
    const stage = createStage(
      host.current,
      (root) => (actor = make.current(root)),
      { ...options, playing: latest.current.playing },
      {
        onReady: () => latest.current.onReady(),
        onFail: () => latest.current.onFail(),
        onTired: () => latest.current.onTired(),
        onActive: (id) => latest.current.onActive(id),
      },
    );
    live.current = stage && actor ? { stage, actor } : null;
    if (latest.current.free) stage?.free(true);
    return () => {
      live.current = null;
      stage?.dispose();
    };
    // The options are constants of the scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => live.current?.stage.play(props.playing), [props.playing]);
  useEffect(() => live.current?.stage.free(props.free), [props.free]);

  const act = useRef((change: (actor: A) => void) => {
    if (!live.current) return;
    change(live.current.actor);
    live.current.stage.wake();
  });
  return { host, act: act.current };
}

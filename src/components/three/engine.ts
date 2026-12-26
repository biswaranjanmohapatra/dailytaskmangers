/**
 * The stage shared by the 3D scenes: renderer, light, camera, turning by hand, and the clock.
 *
 * It draws only while it is on screen and the tab is open. The idle motion runs at no more than
 * 30 frames a second and stops with the pause button; a change (a finished task, new data) always
 * plays at full speed. A device that cannot keep up first loses sharpness and shadows, then the
 * idle motion.
 */
import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShadowMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";

export type Css = (name: string) => Color;

export type Actor = {
  /** Reads its colours again: at the start and when the theme changes. */
  paint(css: Css): void;
  /**
   * Moves everything to `now` (ms). `idle` is the time in seconds spent in motion, which stands
   * still while paused. Returns true while something other than the idle motion is under way.
   */
  step(now: number, dt: number, idle: number): boolean;
  /** Lays the scene out for this shape of canvas and says how much room it needs. */
  layout(aspect: number): { width: number; depth: number; height: number };
  /** What the pointer is on. */
  pick?(ray: Raycaster): string | null;
  dispose(): void;
};

export type StageEvents = {
  onReady(): void;
  onFail(): void;
  /** The device cannot keep up, even with the plain picture: the idle motion should stop. */
  onTired(): void;
  onActive?(id: string | null): void;
};

export type StageOptions = {
  playing: boolean;
  /** Resting direction of the scene, in radians. */
  yaw: number;
  /** How far the idle motion turns it to each side, in radians. */
  sway: number;
  /** Seconds for one turn to and fro. */
  period: number;
  /** Camera height as an angle above the floor. */
  pitch: number;
};

export type Stage = { play(on: boolean): void; wake(): void; dispose(): void };

const FRAME_MS = 1000 / 30;
const HOME_AFTER_MS = 2200;

export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
export const easeOut = (t: number) => 1 - (1 - clamp(t, 0, 1)) ** 3;
export const easeInOut = (t: number) => {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
};
/** Falls, bounces twice and rests: 0 at the start, 1 on the ground. */
export function bounceOut(t: number): number {
  const c = clamp(t, 0, 1);
  if (c < 0.5) return 4 * c * c;
  if (c < 0.8) return 1 - 0.14 * (1 - ((c - 0.65) / 0.15) ** 2);
  return 1 - 0.035 * (1 - ((c - 0.9) / 0.1) ** 2);
}

export function createStage(
  host: HTMLElement,
  build: (root: Group) => Actor,
  options: StageOptions,
  events: StageEvents,
): Stage | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  } catch {
    events.onFail();
    return null;
  }
  const canvas = renderer.domElement;
  canvas.className = "block h-full w-full";
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  host.append(canvas);

  const scene = new Scene();
  const root = new Group();
  scene.add(root);
  const sky = new HemisphereLight(0xffffff, 0xc7cede, 1.9);
  const sun = new DirectionalLight(0xffffff, 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.05;
  sun.shadow.bias = -0.0015;
  sun.shadow.radius = 5;
  const fill = new DirectionalLight(0xdbe6ff, 0.55);
  scene.add(sky, sun, sun.target, fill);
  const shade = new ShadowMaterial({ opacity: 0.16, depthWrite: false });
  const floor = new Mesh(new PlaneGeometry(1, 1), shade);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.03;
  floor.receiveShadow = true;
  scene.add(floor);
  const camera = new PerspectiveCamera(26, 1, 1, 400);

  const actor = build(root);

  /** Camera distance and aim for each direction the scene can be turned to. */
  const ANGLES = 24;
  let views: { distance: number; aim: number }[] = [];
  let home = { distance: 1, aim: 0 };
  const away = new Vector3(0, Math.sin(options.pitch), Math.cos(options.pitch));
  const aimAt = ({ distance, aim }: { distance: number; aim: number }) => {
    camera.position.set(0, aim, 0).addScaledVector(away, distance);
    camera.lookAt(0, aim, 0);
    camera.updateMatrixWorld();
  };
  const fit = (aspect: number) => {
    const { width, depth, height } = actor.layout(aspect);
    camera.aspect = aspect;
    const p = new Vector3();
    const fitAt = (angle: number) => {
      const corners = [0, height].flatMap((y) =>
        [-1, 1].flatMap((x) =>
          [-1, 1].map((z) =>
            new Vector3((x * width) / 2, y, (z * depth) / 2).applyAxisAngle(root.up, angle),
          ),
        ),
      );
      const view = { distance: Math.max(width, depth, height) * 3, aim: height / 2 };
      for (let i = 0; i < 20; i++) {
        camera.near = view.distance / 20;
        camera.far = view.distance * 3;
        camera.updateProjectionMatrix();
        aimAt(view);
        let [side, low, high] = [0, Infinity, -Infinity];
        for (const v of corners) {
          p.copy(v).project(camera);
          side = Math.max(side, Math.abs(p.x));
          low = Math.min(low, p.y);
          high = Math.max(high, p.y);
        }
        const half = Math.tan((camera.fov * Math.PI) / 360) * view.distance;
        view.aim += ((low + high) / 2) * half * 0.9;
        view.distance *= 1 + (Math.max(side / 0.97, (high - low) / 2 / 0.95) - 1) * 0.85;
      }
      return view;
    };
    views = Array.from({ length: ANGLES }, (_, i) =>
      fitAt(options.yaw + (i / ANGLES) * Math.PI * 2),
    );
    home = [-1, -0.5, 0, 0.5, 1]
      .map((k) => fitAt(options.yaw + k * options.sway))
      .reduce((a, b) => (b.distance > a.distance ? b : a));
    camera.near = home.distance / 20;
    camera.far = home.distance * 4;
    camera.updateProjectionMatrix();

    const size = (Math.hypot(width, depth) / 2 + height * 0.5) * 1.1;
    sun.position.set(-size * 0.8, size * 2, size * 0.9);
    fill.position.set(size * 2, size * 0.8, size);
    Object.assign(sun.shadow.camera, {
      left: -size,
      right: size,
      top: size,
      bottom: -size,
      near: 0.1,
      far: size * 5,
    });
    sun.shadow.camera.updateProjectionMatrix();
    floor.scale.setScalar(size * 6);
  };
  /** Steps back while the scene is turned to a side that needs more room. */
  const follow = (off: number) => {
    const at = (((off / (Math.PI * 2)) % 1) + 1) * ANGLES;
    const [a, b] = [views[Math.floor(at) % ANGLES]!, views[Math.ceil(at) % ANGLES]!];
    const part = at % 1;
    const distance = a.distance + (b.distance - a.distance) * part;
    const need = Math.max(0, distance / home.distance - 1);
    aimAt({
      distance: home.distance * (1 + need),
      aim: home.aim + (a.aim + (b.aim - a.aim) * part - home.aim) * Math.min(1, need * 8),
    });
  };

  const paint = () => {
    const css = getComputedStyle(host);
    actor.paint((name) => new Color(css.getPropertyValue(name).trim()));
    const dark = !!host.closest(".dark");
    shade.opacity = dark ? 0.45 : 0.16;
    sky.intensity = dark ? 1.35 : 1.9;
    sun.intensity = dark ? 2.1 : 2.5;
  };

  let playing = options.playing;
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = 0;
  let idle = 0;
  let onScreen = false;
  let sized = false;
  let ready = false;
  let gone = false;
  /** Turned by hand: how far, how fast, and since when it has been left alone. */
  let turn = 0;
  let speed = 0;
  let released = 0;
  let drag: { x: number; turn: number; at: number } | null = null;

  let slow = 0;
  let measured = 0;
  let quality = 2;
  const keepUp = (gap: number) => {
    measured++;
    if (gap > 60) slow++;
    if (measured < 24) return;
    if (slow > 14 && quality > 0) {
      quality--;
      if (quality === 1) {
        renderer.setPixelRatio(1);
        sun.castShadow = false;
        resize();
      } else events.onTired();
    }
    measured = slow = 0;
  };

  const draw = (now: number) => {
    frame = 0;
    if (!onScreen || !sized || gone || document.hidden) {
      last = 0;
      return;
    }
    const gap = last ? now - last : 16;
    if (last) keepUp(gap);
    last = now;
    const dt = Math.min(gap, 60) / 1000;
    if (playing) idle += dt;
    if (!drag) {
      turn += speed * dt;
      speed *= Math.exp(-dt * 3.2);
      if (playing && now - released > HOME_AFTER_MS) {
        turn = Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.exp(-dt * 1.6);
        speed = 0;
      }
    }
    const off = turn + Math.sin((idle / options.period) * Math.PI * 2) * options.sway;
    root.rotation.y = options.yaw + off;
    follow(off);
    const busy = actor.step(now, dt, idle);
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      events.onReady();
    }
    if (busy || drag || Math.abs(speed) > 0.02) wake();
    else if (playing) {
      timer = setTimeout(wake, Math.max(0, FRAME_MS - 8 - (performance.now() - now)));
    } else last = 0;
  };
  const wake = () => {
    clearTimeout(timer);
    if (!gone) frame ||= requestAnimationFrame(draw);
  };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    sized = true;
    renderer.setSize(w, h, false);
    fit(w / h);
    wake();
  };

  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  const sight = new IntersectionObserver(([entry]) => {
    onScreen = !!entry?.isIntersecting;
    if (onScreen) wake();
  });
  sight.observe(host);
  const themes = new MutationObserver(() => {
    paint();
    wake();
  });
  themes.observe(document.documentElement, { attributeFilter: ["class"] });
  const shell = host.closest(".min-h-screen");
  if (shell) themes.observe(shell, { attributeFilter: ["class"] });
  document.addEventListener("visibilitychange", wake);

  // Drag sideways to turn. Up and down keeps scrolling the page (touch-action: pan-y).
  const ray = new Raycaster();
  const pointer = new Vector2();
  const point = (e: PointerEvent) => {
    if (!actor.pick || !events.onActive) return;
    const r = host.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    ray.setFromCamera(pointer, camera);
    events.onActive(actor.pick(ray));
    wake();
  };
  const down = (e: PointerEvent) => {
    drag = { x: e.clientX, turn, at: e.timeStamp };
    speed = 0;
    host.setPointerCapture(e.pointerId);
    if (e.pointerType !== "mouse") point(e);
  };
  const move = (e: PointerEvent) => {
    if (!drag) {
      if (e.pointerType === "mouse") point(e);
      return;
    }
    const next = drag.turn + (e.clientX - drag.x) * 0.008;
    speed = clamp(((next - turn) / Math.max(8, e.timeStamp - drag.at)) * 1000, -5, 5);
    drag.at = e.timeStamp;
    turn = next;
    wake();
  };
  const up = (e: PointerEvent) => {
    if (drag && e.timeStamp - drag.at > 80) speed = 0;
    drag = null;
    released = performance.now();
    wake();
  };
  const lost = (e: Event) => {
    e.preventDefault();
    events.onFail();
  };
  host.addEventListener("pointerdown", down);
  host.addEventListener("pointermove", move);
  host.addEventListener("pointerup", up);
  host.addEventListener("pointercancel", up);
  canvas.addEventListener("webglcontextlost", lost);

  paint();
  resize();

  return {
    play(on) {
      playing = on;
      wake();
    },
    wake,
    dispose() {
      gone = true;
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      themes.disconnect();
      document.removeEventListener("visibilitychange", wake);
      host.removeEventListener("pointerdown", down);
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerup", up);
      host.removeEventListener("pointercancel", up);
      canvas.removeEventListener("webglcontextlost", lost);
      actor.dispose();
      floor.geometry.dispose();
      shade.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

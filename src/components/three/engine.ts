/**
 * The stage shared by the 3D scenes: renderer, light, camera, turning by hand, and the clock.
 *
 * The camera flies in at the start and then keeps moving slowly: from side to side and up and down.
 * In the full-screen view ("free") it circles the scene, and dragging also tilts and zooms.
 *
 * It draws only while it is on screen and the tab is open. The idle motion stops with the pause
 * button and runs at no more than 30 frames a second on touch devices, to save their battery; a
 * change (a finished task, new data) always plays at full speed. A device that cannot keep up first loses sharpness and shadows, then the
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
  layout(aspect: number): {
    width: number;
    depth: number;
    height: number;
    /** Full width when the scene goes on past the edges of the picture. */
    reach?: number;
  };
  /** The full-screen view was opened or closed; a new layout follows. */
  free?(on: boolean): void;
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
  /** How far the idle motion raises and lowers the camera, in radians. */
  crane: number;
};

export type Stage = {
  play(on: boolean): void;
  /** Full screen: circle the scene, tilt and zoom. */
  free(on: boolean): void;
  wake(): void;
  dispose(): void;
};

const TOUCH_FRAME_MS = 1000 / 30;
const HOME_AFTER_MS = 2200;
const INTRO_MS = 2100;
/** Radians a second around the scene in the full-screen view. */
const ORBIT = 0.16;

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
  sun.shadow.mapSize.setScalar(matchMedia("(hover: hover)").matches ? 2048 : 1024);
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
  const away = new Vector3();
  const aimAt = ({ distance, aim }: { distance: number; aim: number }, pitch = options.pitch) => {
    away.set(0, Math.sin(pitch), Math.cos(pitch));
    camera.position.set(0, aim, 0).addScaledVector(away, distance);
    camera.lookAt(0, aim, 0);
    camera.updateMatrixWorld();
  };
  const fit = (aspect: number) => {
    const { width, depth, height, reach = width } = actor.layout(aspect);
    camera.aspect = aspect;
    const p = new Vector3();
    const fitAt = (angle: number, pitch = options.pitch) => {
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
        aimAt(view, pitch);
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
    const poses = [-1, -0.5, 0, 0.5, 1].flatMap((k) =>
      [-1, 1].map((c) => fitAt(options.yaw + k * options.sway, options.pitch + c * options.crane)),
    );
    // Far enough for every pose of the idle motion, and aimed at the middle of them.
    home = {
      distance: Math.max(...poses.map((p) => p.distance)),
      aim: poses.reduce((sum, p) => sum + p.aim, 0) / poses.length,
    };
    camera.near = home.distance / 20;
    camera.far = home.distance * 5;
    camera.updateProjectionMatrix();

    const size = (Math.hypot((width + reach) / 2, depth) / 2 + height * 0.5) * 1.1;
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
  const follow = (off: number, pitch: number, zoom: number) => {
    const at = (((off / (Math.PI * 2)) % 1) + 1) * ANGLES;
    const [a, b] = [views[Math.floor(at) % ANGLES]!, views[Math.ceil(at) % ANGLES]!];
    const part = at % 1;
    const distance = a.distance + (b.distance - a.distance) * part;
    const need = Math.max(0, distance / home.distance - 1);
    aimAt(
      {
        distance: home.distance * (1 + need) * zoom,
        aim: home.aim + (a.aim + (b.aim - a.aim) * part - home.aim) * Math.min(1, need * 8),
      },
      pitch,
    );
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
  let drag: { x: number; y: number; turn: number; tilt: number; at: number } | null = null;
  let free = false;
  let tilt = 0;
  let zoom = 1;
  const fingers = new Map<number, { x: number; y: number }>();
  let intro = options.playing ? 0 : 1;
  const idleFrame = matchMedia("(hover: hover)").matches ? 0 : TOUCH_FRAME_MS;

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
    if (!playing) intro = 1;
    else if (intro < 1) intro = Math.min(1, intro + Math.min(gap, 250) / INTRO_MS);
    if (!drag) {
      turn += speed * dt;
      speed *= Math.exp(-dt * 3.2);
      if (free) {
        if (playing) turn += ORBIT * dt;
      } else if (playing && now - released > HOME_AFTER_MS) {
        turn = Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.exp(-dt * 1.6);
        speed = 0;
      }
    }
    if (!free && (tilt || zoom !== 1)) {
      const back = Math.exp(-dt * 6);
      tilt = Math.abs(tilt) < 0.002 ? 0 : tilt * back;
      zoom = Math.abs(zoom - 1) < 0.002 ? 1 : 1 + (zoom - 1) * back;
    }
    const phase = (idle / options.period) * Math.PI * 2;
    const far = 1 - easeInOut(intro);
    const off = turn + Math.sin(phase) * options.sway - far * 1.15;
    root.rotation.y = options.yaw + off;
    follow(
      off,
      clamp(options.pitch + Math.sin(phase * 0.62) * options.crane + tilt + far * 0.5, 0.08, 1.4),
      zoom * (1 + far * 0.7),
    );
    const busy = actor.step(now, dt, idle);
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      events.onReady();
    }
    const settling = intro < 1 || (!free && (tilt !== 0 || zoom !== 1));
    if (busy || drag || settling || Math.abs(speed) > 0.02 || (playing && !idleFrame)) wake();
    else if (playing) {
      timer = setTimeout(wake, Math.max(0, idleFrame - 8 - (performance.now() - now)));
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

  // Drag sideways to turn. Up and down keeps scrolling the page (touch-action: pan-y), except in the
  // full-screen view, where it tilts the camera.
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
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag = { x: e.clientX, y: e.clientY, turn, tilt, at: e.timeStamp };
    speed = 0;
    host.setPointerCapture(e.pointerId);
    if (e.pointerType !== "mouse") point(e);
  };
  const move = (e: PointerEvent) => {
    if (!drag) {
      if (e.pointerType === "mouse") point(e);
      return;
    }
    const [other] = [...fingers].filter(([id]) => id !== e.pointerId);
    const before = fingers.get(e.pointerId);
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (free && other && before) {
      const span = (p: { x: number; y: number }) =>
        Math.max(20, Math.hypot(p.x - other[1].x, p.y - other[1].y));
      zoom = clamp((zoom * span(before)) / span({ x: e.clientX, y: e.clientY }), 0.4, 1.8);
      drag = { x: e.clientX, y: e.clientY, turn, tilt, at: e.timeStamp };
      wake();
      return;
    }
    if (free) {
      const pitch = options.pitch;
      tilt = clamp(drag.tilt + (e.clientY - drag.y) * 0.006, 0.1 - pitch, 1.38 - pitch);
    }
    const next = drag.turn + (e.clientX - drag.x) * 0.008;
    speed = clamp(((next - turn) / Math.max(8, e.timeStamp - drag.at)) * 1000, -5, 5);
    drag.at = e.timeStamp;
    turn = next;
    wake();
  };
  const up = (e: PointerEvent) => {
    fingers.delete(e.pointerId);
    if (drag && e.timeStamp - drag.at > 80) speed = 0;
    // One finger of two was lifted: the other one goes on from where it is.
    const [rest] = fingers.values();
    drag = rest ? { ...rest, turn, tilt, at: e.timeStamp } : null;
    released = performance.now();
    wake();
  };
  const wheel = (e: WheelEvent) => {
    if (!free) return;
    e.preventDefault();
    zoom = clamp(zoom * Math.exp(e.deltaY * 0.0012), 0.4, 1.8);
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
  host.addEventListener("wheel", wheel, { passive: false });
  canvas.addEventListener("webglcontextlost", lost);

  paint();
  resize();

  return {
    play(on) {
      playing = on;
      wake();
    },
    free(on) {
      free = on;
      host.style.touchAction = on ? "none" : "";
      released = performance.now();
      actor.free?.(on);
      resize();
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
      host.removeEventListener("wheel", wheel);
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

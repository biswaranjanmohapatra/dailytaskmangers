import { useEffect, useRef } from "react";
import {
  AmbientLight,
  BoxGeometry,
  Color,
  DirectionalLight,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  OrthographicCamera,
  Raycaster,
  Scene,
  Vector2,
  WebGLRenderer,
} from "three";

import { BASE, SPACING, blockCount, type Tower } from "./blocks";

const DROP_MS = 620;
const LAYER_DELAY_MS = 55;
const MAX_TURN = 0.6;

type Props = {
  towers: Tower[];
  per: number;
  active: string | null;
  onActive: (id: string | null) => void;
  /** First picture drawn: the flat drawing behind it can go. */
  onReady: () => void;
  /** WebGL is missing or was lost: the flat drawing stays. */
  onFail: () => void;
};

/**
 * One block per solved problem (or per `per` problems), stacked by difficulty and platform.
 * Draws only when something changes: while the blocks are set down once, while it is turned, and
 * when the theme, size or data change. Nothing runs at rest or off screen.
 */
export default function BlocksScene({ towers, per, active, onActive, onReady, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ highlight: (id: string | null) => void } | null>(null);
  const events = useRef({ onActive, onReady, onFail });
  events.current = { onActive, onReady, onFail };
  const shape = towers.map((t) => `${t.id}:${t.count}:${t.color}`).join("|");

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      events.current.onFail();
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.className = "block h-full w-full";
    el.append(renderer.domElement);

    const scene = new Scene();
    const camera = new OrthographicCamera();
    camera.position.set(30, 27, 30);
    camera.lookAt(0, 0, 0);
    scene.add(new AmbientLight(0xffffff, 1.5));
    const sun = new DirectionalLight(0xffffff, 2.4);
    sun.position.set(-3, 26, 12);
    scene.add(sun);

    // The towers stand along the screen's horizontal, which is this diagonal in the scene.
    const world = new Group();
    scene.add(world);
    const box = new BoxGeometry(0.93, 0.93, 0.93);

    const style = () => getComputedStyle(el);
    const plates: Mesh<BoxGeometry, MeshLambertMaterial>[] = [];
    const plate = new BoxGeometry(BASE + 0.5, 0.2, BASE + 0.5);
    let topLayer = 1;
    const meshes = towers.map((t, i) => {
      const blocks = blockCount(t.count, per);
      topLayer = Math.max(topLayer, Math.ceil(blocks / (BASE * BASE)));
      const mesh = new InstancedMesh(box, new MeshLambertMaterial(), Math.max(1, blocks));
      mesh.count = blocks;
      mesh.frustumCulled = false;
      const along = ((i - (towers.length - 1) / 2) * SPACING * 1.1) / Math.SQRT2;
      mesh.position.set(along, 0, -along);
      mesh.userData["id"] = t.id;
      const base = new Mesh(plate, new MeshLambertMaterial());
      base.position.set(along, -0.1, -along);
      plates.push(base);
      world.add(base, mesh);
      return mesh;
    });

    let highlighted: string | null = null;
    const paint = () => {
      const css = style();
      const muted = new Color(css.getPropertyValue("--muted").trim());
      meshes.forEach((mesh, i) => {
        const color = new Color(css.getPropertyValue(towers[i]!.color).trim());
        if (highlighted && highlighted !== towers[i]!.id) color.lerp(muted, 0.72);
        mesh.material.color.copy(color);
        plates[i]!.material.color.copy(muted);
      });
    };

    const matrix = new Matrix4();
    const place = (elapsed: number): boolean => {
      let moving = false;
      for (const mesh of meshes) {
        for (let n = 0; n < mesh.count; n++) {
          const layer = Math.floor(n / (BASE * BASE));
          const inLayer = n % (BASE * BASE);
          const t = Math.min(1, Math.max(0, (elapsed - layer * LAYER_DELAY_MS) / DROP_MS));
          if (t < 1) moving = true;
          const eased = 1 - (1 - t) ** 3;
          matrix.makeScale(t ? 1 : 0, t ? 1 : 0, t ? 1 : 0);
          matrix.setPosition(
            (inLayer % BASE) - (BASE - 1) / 2,
            layer + 0.5 + (1 - eased) * 5,
            Math.floor(inLayer / BASE) - (BASE - 1) / 2,
          );
          mesh.setMatrixAt(n, matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
        // Hovering asks the mesh where it is; the cached answer is from before the move.
        mesh.boundingSphere = null;
      }
      return moving;
    };

    let frame = 0;
    let started: number | null = null;
    let settled = false;
    let visible = false;
    let ready = false;
    const draw = (now: number) => {
      frame = 0;
      if (!visible) return;
      if (!settled) {
        started ??= now;
        settled = !place(now - started);
      }
      renderer.render(scene, camera);
      if (!ready) {
        ready = true;
        events.current.onReady();
      }
      if (!settled) request();
    };
    const request = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      const across = towers.length * SPACING * 1.1 + 1.5;
      const tall = topLayer * 0.8 + BASE * 1.05 + 1.2;
      const unit = Math.max(across / w, tall / h);
      camera.left = (-w * unit) / 2;
      camera.right = (w * unit) / 2;
      // The floor keeps its place near the lower edge; the space grows upwards.
      camera.bottom = -BASE * 0.62 - 0.4;
      camera.top = camera.bottom + h * unit;
      camera.near = -60;
      camera.far = 140;
      camera.updateProjectionMatrix();
      request();
    };

    const sizes = new ResizeObserver(resize);
    sizes.observe(el);
    const views = new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
      if (visible) request();
    });
    views.observe(el);
    const themes = new MutationObserver(() => {
      paint();
      request();
    });
    themes.observe(document.documentElement, { attributeFilter: ["class"] });

    // Turning: drag sideways. Vertical movement keeps scrolling the page (touch-action: pan-y).
    let drag: { x: number; turn: number } | null = null;
    const ray = new Raycaster();
    const pointer = new Vector2();
    const towerAt = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        1 - ((e.clientY - r.top) / r.height) * 2,
      );
      ray.setFromCamera(pointer, camera);
      const hit = ray.intersectObjects(meshes, false)[0];
      return hit ? String(hit.object.userData["id"]) : null;
    };
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, turn: world.rotation.y };
      el.setPointerCapture(e.pointerId);
      if (e.pointerType !== "mouse") events.current.onActive(towerAt(e));
    };
    const move = (e: PointerEvent) => {
      if (drag) {
        const turn = drag.turn + (e.clientX - drag.x) * 0.006;
        world.rotation.y = Math.min(MAX_TURN, Math.max(-MAX_TURN, turn));
        request();
      } else if (e.pointerType === "mouse") events.current.onActive(towerAt(e));
    };
    const up = () => (drag = null);
    const lost = (e: Event) => {
      e.preventDefault();
      events.current.onFail();
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    renderer.domElement.addEventListener("webglcontextlost", lost);

    paint();
    resize();
    api.current = {
      highlight: (id) => {
        highlighted = id;
        paint();
        request();
      },
    };

    return () => {
      api.current = null;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      views.disconnect();
      themes.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      renderer.domElement.removeEventListener("webglcontextlost", lost);
      for (const mesh of meshes) {
        mesh.material.dispose();
        mesh.dispose();
      }
      for (const p of plates) p.material.dispose();
      box.dispose();
      plate.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
    // `shape` stands for the towers' content.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shape, per]);

  useEffect(() => api.current?.highlight(active), [active, shape, per]);

  return (
    <div
      ref={host}
      aria-hidden="true"
      // Through React, so that it comes before the "enter" of a legend row moved to directly.
      onPointerLeave={() => onActive(null)}
      className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
    />
  );
}

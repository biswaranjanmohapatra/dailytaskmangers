import { useEffect } from "react";
import {
  Color,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  RingGeometry,
  Shape,
  Vector3,
  type Raycaster,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { bounceOut, clamp, easeInOut, easeOut, type Actor, type Css } from "./engine";
import type { SceneProps } from "./Stage3D";
import { textPlane } from "./text";
import { useStage } from "./useStage";

export type StackTask = { id: string; label: string; done: boolean };
export type StackData = {
  title: string;
  tasks: StackTask[];
  /** The task of the running focus timer and how much of its time has passed (0 to 1). */
  focus: { id: string; part: number } | null;
};

const W = 6.4;
const D = 4.6;
const H = 1.05;
const PLINTH = 0.95;
/** Open tasks hang apart above the finished ones, which rest on each other. */
const SHUT = H + 0.05;
const APART = H + 0.42;
const HOVER = 0.6;
const MOVE_MS = 950;
const PARTY_MS = 2200;
const BITS = 30;

function star(): ExtrudeGeometry {
  const shape = new Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.44 : 1;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  return new ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelSize: 0.09,
    bevelThickness: 0.1,
    bevelSegments: 3,
  }).translate(0, 0, -0.14);
}

/** The day's tasks as slabs: open ones hang in the air, finished ones drop onto the stack. */
class TaskStack implements Actor {
  private box = new RoundedBoxGeometry(W, H, D, 4, 0.18);
  private plinthBox = new RoundedBoxGeometry(W + 1.3, PLINTH, D + 1.3, 4, 0.2);
  private plinth = new Mesh(this.plinthBox, new MeshStandardMaterial({ roughness: 0.5 }));
  private title;
  private slabs;
  private pile = new Group();
  /** Runs along the slab of the task in focus as its time passes. */
  private fill = new Mesh(
    new RoundedBoxGeometry(W + 0.04, H + 0.04, D + 0.04, 4, 0.19),
    new MeshStandardMaterial({ roughness: 0.4 }),
  );
  private focus: StackData["focus"] = null;
  private part = 0;
  /** The fill is a skin around the whole slab that is only drawn up to here. */
  private reach = { value: 0 };
  private star = new Mesh(star(), new MeshStandardMaterial({ roughness: 0.3, metalness: 0.1 }));
  private ring = new Mesh(
    new RingGeometry(0.86, 1, 48),
    new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  private bits: InstancedMesh;
  private flight: { v: Vector3; spin: Vector3 }[] = [];
  private colors = { open: new Color(), done: new Color(), ink: new Color(), paper: new Color() };
  private active: string | null = null;
  private pulse = -Infinity;
  private party = -Infinity;
  private crowned = -Infinity;
  private started: number | null = null;
  private now = 0;
  private next: StackData | null = null;

  constructor(root: Group, data: StackData) {
    this.plinth.position.y = PLINTH / 2;
    this.plinth.receiveShadow = this.plinth.castShadow = true;
    this.title = textPlane(W, PLINTH * 0.8, { left: data.title }, 0.66);
    this.title.position.set(0, PLINTH / 2, (D + 1.3) / 2 + 0.01);
    this.slabs = data.tasks.map((task) => {
      const body = new Mesh(this.box, new MeshStandardMaterial({ roughness: 0.42 }));
      body.castShadow = body.receiveShadow = true;
      body.userData["id"] = task.id;
      const label = textPlane(W - 0.9, H * 0.72, { left: task.label }, 0.7);
      label.position.z = D / 2 + 0.035;
      const tick = textPlane(1, H * 0.8, { center: "✓" }, 0.9);
      tick.position.set(W / 2 - 0.75, 0, D / 2 + 0.04);
      const slab = new Group();
      slab.add(body, label, tick);
      this.pile.add(slab);
      return {
        id: task.id,
        done: task.done,
        slab,
        body,
        label,
        tick,
        /** 0 open, 1 finished: the colour. */
        tone: task.done ? 1 : 0,
        lift: 0,
        front: 0,
        from: { y: 0, air: 0 },
        to: { y: 0, air: 0 },
        at: 0,
        around: false,
        start: -Infinity,
      };
    });
    this.arrange();
    for (const s of this.slabs) s.from = { ...s.to };
    if (this.allDone) this.crowned = 0;
    this.fill.visible = false;
    this.fill.receiveShadow = true;
    this.fill.material.onBeforeCompile = (shader) => {
      shader.uniforms["reach"] = this.reach;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying float vAlong;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlong = position.x;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform float reach;\nvarying float vAlong;",
        )
        .replace("void main() {", "void main() {\nif (vAlong > reach) discard;");
    };
    this.star.castShadow = true;
    this.star.scale.setScalar(0);
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.renderOrder = 1;
    const bit = new RoundedBoxGeometry(0.3, 0.3, 0.3, 1, 0.05);
    this.bits = new InstancedMesh(bit, new MeshStandardMaterial({ roughness: 0.5 }), BITS);
    this.bits.frustumCulled = false;
    this.bits.visible = false;
    root.add(this.plinth, this.title, this.pile, this.star, this.ring, this.bits);
  }

  private get allDone() {
    return this.slabs.length > 0 && this.slabs.every((s) => s.done);
  }
  private get top() {
    return PLINTH + this.slabs.length * SHUT;
  }

  /** Gives every slab its place: finished ones at the bottom in their order, then the open ones. */
  private arrange() {
    const done = this.slabs.filter((s) => s.done);
    const open = this.slabs.filter((s) => !s.done);
    done.forEach((s, i) => (s.to = { y: PLINTH + H / 2 + 0.03 + i * SHUT, air: 0 }));
    const base = PLINTH + H / 2 + done.length * SHUT + HOVER;
    open.forEach((s, i) => (s.to = { y: base + i * APART, air: 1 }));
  }

  /** Waits for the next frame: a task finished further down the page drops when the stack is seen. */
  update(data: StackData) {
    this.next = data;
  }

  private apply(data: StackData) {
    const before = [...this.slabs].sort((a, b) => a.to.y - b.to.y);
    const finished = this.allDone;
    const changed = new Set<string>();
    for (const s of this.slabs) {
      const done = !!data.tasks.find((t) => t.id === s.id)?.done;
      if (done !== s.done) changed.add(s.id);
      s.done = done;
    }
    if (!changed.size) return;
    const places = this.slabs.map((s) => ({ y: s.slab.position.y, air: s.to.air }));
    this.arrange();
    const after = [...this.slabs].sort((a, b) => a.to.y - b.to.y);
    this.slabs.forEach((s, i) => {
      s.from = places[i]!;
      s.start = this.now;
      // A slab that passes others goes around them instead of through them.
      s.around = changed.has(s.id) && before.indexOf(s) !== after.indexOf(s);
      if (s.done && changed.has(s.id)) this.pulse = this.now + MOVE_MS * (s.around ? 0.95 : 0.5);
    });
    if (this.allDone && !finished) {
      this.party = this.now + MOVE_MS * 0.8;
      this.crowned = this.party + 250;
      this.flight = Array.from({ length: BITS }, (_, i) => {
        const a = (i / BITS) * Math.PI * 2 + Math.random() * 0.4;
        const out = 2.2 + Math.random() * 3.4;
        return {
          v: new Vector3(Math.cos(a) * out, 5 + Math.random() * 4, Math.sin(a) * out),
          spin: new Vector3(Math.random(), Math.random(), Math.random()).normalize(),
        };
      });
    } else if (!this.allDone) this.crowned = this.party = -Infinity;
  }

  highlight(id: string | null) {
    this.active = id;
  }

  paint(css: Css) {
    this.colors = {
      open: css("--slab"),
      done: css("--done"),
      ink: css("--slab-ink"),
      paper: css("--done-ink"),
    };
    this.plinth.material.color = css("--stage");
    this.title.material.color = css("--stage-ink");
    this.star.material.color = css("--star");
    this.fill.material.color = css("--star");
    this.ring.material.color = css("--done");
    const palette = ["--done", "--stage", "--star", "--lc-medium"].map(css);
    for (let i = 0; i < BITS; i++) this.bits.setColorAt(i, palette[i % palette.length]!);
    if (this.bits.instanceColor) this.bits.instanceColor.needsUpdate = true;
  }

  layout() {
    const open = this.slabs.length * APART + HOVER;
    return { width: W + 1.5, depth: D + 1.5, height: PLINTH + open };
  }

  step(now: number, dt: number, idle: number): boolean {
    this.now = now;
    this.started ??= now;
    if (this.next) {
      this.focus = this.next.focus;
      this.apply(this.next);
    }
    this.next = null;
    let busy = now - this.started < 1600;
    const smooth = 1 - Math.exp(-dt * 9);

    this.slabs.forEach((s, i) => {
      const t = (now - s.start) / MOVE_MS;
      if (t < 1) busy = true;
      const { from, to } = s;
      let y: number;
      let x = 0;
      if (s.around) {
        y = from.y + (to.y - from.y) * easeInOut((t - 0.3) / 0.35);
        x = (W + 1) * (easeInOut(t / 0.35) - easeInOut((t - 0.62) / 0.38));
      } else {
        const falls = from.air > to.air;
        y = from.y + (to.y - from.y) * (falls ? bounceOut(t) : easeInOut(t));
      }
      const air = from.air + (to.air - from.air) * easeInOut(t);
      y += Math.sin(idle * 1.5 + i * 0.9) * 0.24 * air;
      // At the start the slabs come down one after another.
      const arrive = clamp((now - this.started! - i * 130) / 850, 0, 1);
      y += (1 - (to.air ? easeOut(arrive) : bounceOut(arrive))) * 7;
      const wish = this.active === s.id ? 1 : 0;
      s.lift += (wish - s.lift) * smooth;
      if (Math.abs(wish - s.lift) > 0.01) busy = true;
      // The slab of the task in focus stands out to the front.
      const front = this.focus?.id === s.id && !s.done ? 1 : 0;
      s.front += (front - s.front) * smooth * 0.5;
      if (Math.abs(front - s.front) > 0.01) busy = true;
      s.slab.position.set(x, y, s.lift * 0.9 + s.front * 1.1);
      if (front) this.runFill(s.slab, dt);
      s.slab.rotation.y = Math.sin(idle * 0.9 + i * 1.3) * 0.11 * air;
      s.slab.scale.setScalar(arrive ? 1 : 0.0001);

      const tone = s.done ? 1 : 0;
      s.tone += (tone - s.tone) * smooth;
      if (Math.abs(tone - s.tone) > 0.01) busy = true;
      s.body.material.color.lerpColors(this.colors.open, this.colors.done, s.tone);
      s.label.material.color.lerpColors(this.colors.ink, this.colors.paper, s.tone);
      s.tick.material.color.copy(this.colors.paper);
      s.tick.material.opacity = s.tone;
    });

    if (!this.slabs.some((s) => s.id === this.focus?.id && !s.done)) this.fill.visible = false;
    else if (Math.abs(this.focus!.part - this.part) > 0.002) busy = true;

    const wave = (now - this.pulse) / 900;
    if (wave < 1) busy = true;
    this.ring.position.y = 0.02;
    this.ring.scale.setScalar(4 + easeOut(wave) * 2.6);
    this.ring.material.opacity = wave > 0 && wave < 1 ? 0.7 * (1 - wave) : 0;

    const party = (now - this.party) / PARTY_MS;
    if (party < 1) busy = true;
    this.pile.rotation.y = party > 0 && party < 1 ? easeInOut(party * 1.15) * Math.PI * 2 : 0;
    this.confetti(party);

    const crown = this.allDone ? clamp((now - this.crowned) / 800, 0, 1) : 0;
    if (this.allDone && crown < 1) busy = true;
    this.star.visible = crown > 0;
    this.star.scale.setScalar(Math.max(0.0001, easeOut(crown) * 1.05));
    this.star.position.y =
      this.top + 1.45 + (1 - bounceOut(crown)) * 3 + Math.sin(idle * 1.8) * 0.12;
    this.star.rotation.y = idle * 0.9 + easeOut(crown) * Math.PI * 2;
    return busy;
  }

  private runFill(slab: Group, dt: number) {
    if (this.fill.parent !== slab) {
      slab.add(this.fill);
      this.part = 0;
    }
    this.part += (this.focus!.part - this.part) * (1 - Math.exp(-dt * 5));
    this.fill.visible = this.part > 0.004;
    this.reach.value = (this.part - 0.5) * (W + 0.05);
  }

  private confetti(t: number) {
    this.bits.visible = t > 0 && t < 1;
    if (!this.bits.visible) return;
    const seconds = (t * PARTY_MS) / 1000;
    const matrix = new Matrix4();
    const turn = new Quaternion();
    const place = new Vector3();
    const size = new Vector3();
    this.flight.forEach(({ v, spin }, i) => {
      place.set(v.x * seconds, this.top + v.y * seconds - 9 * seconds ** 2, v.z * seconds);
      turn.setFromAxisAngle(spin, seconds * 7);
      size.setScalar(clamp((1 - t) * 4, 0, 1));
      this.bits.setMatrixAt(i, matrix.compose(place, turn, size));
    });
    this.bits.instanceMatrix.needsUpdate = true;
  }

  pick(ray: Raycaster) {
    const hit = ray.intersectObjects(
      this.slabs.map((s) => s.body),
      false,
    )[0];
    return hit ? String(hit.object.userData["id"]) : null;
  }

  dispose() {
    this.title.userData.free();
    for (const s of this.slabs) {
      s.label.userData.free();
      s.tick.userData.free();
      s.body.material.dispose();
    }
    for (const mesh of [this.plinth, this.star, this.ring, this.bits, this.fill]) {
      mesh.geometry.dispose();
      (mesh.material as MeshStandardMaterial).dispose();
    }
    this.bits.dispose();
    this.box.dispose();
  }
}

export default function TaskStackScene(props: SceneProps<StackData>) {
  const { data, active, onActive } = props;
  const key = `${data.title}|${data.tasks.map((t) => `${t.id}:${t.label}`).join("|")}`;
  const { host, act } = useStage(
    (root) => new TaskStack(root, data),
    key,
    { yaw: -0.45, sway: 0.62, period: 12, pitch: 0.4, crane: 0.13 },
    props,
  );
  const state = data.tasks.map((t) => (t.done ? 1 : 0)).join("");
  const focus = data.focus ? `${data.focus.id}|${data.focus.part}` : "";
  useEffect(() => act((stack) => stack.update(data)), [state, key, focus]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => act((stack) => stack.highlight(active)), [active, key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div
      ref={host}
      aria-hidden="true"
      onPointerLeave={() => onActive(null)}
      className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
    />
  );
}

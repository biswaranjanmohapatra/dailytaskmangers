import { useEffect } from "react";
import {
  Color,
  ConeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  type Raycaster,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import type { PlanDay } from "@/lib/plan-days";
import { clamp, easeInOut, easeOut, type Actor, type Css } from "./engine";
import type { SceneProps } from "./Stage3D";
import { textPlane } from "./text";
import { useStage } from "./useStage";

const FLOOR = 0.5;
const RISE_MS = 1000;
/** The ball: how many days back it starts, seconds for one hop, and its rest on today. */
const TRAIL = 20;
const HOP = 0.4;
const REST = 3.2;
const BALL = 0.4;
const COLOR = {
  done: "--done",
  partial: "--day-partial",
  missed: "--day-missed",
  today: "--stage",
  ahead: "--day-ahead",
} as const;

/** Taller with every finished task, but one very busy day does not flatten the others. */
const heightOf = (d: PlanDay) => {
  if (d.state === "ahead") return 0.22;
  if (d.state === "missed") return 0.3;
  return 0.75 + Math.sqrt(d.count) * (d.state === "today" ? 0.75 : 0.95);
};

const monthName = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" });

export type CityData = {
  days: PlanDay[];
  /** The day the replay has reached, as an index; null when the plan is shown as it is. */
  replay: number | null;
};

/** Windows on the walls, two across and one row for each storey, without a texture. */
function addWindows(material: MeshStandardMaterial, pane: { value: Color }) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms["pane"] = pane;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vAt;\nvarying vec3 vWall;\nvarying float vTall;",
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vTall = length(instanceMatrix[1].xyz);
        vAt = vec3(position.x, position.y * vTall, position.z);
        vWall = normal;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 pane;\nvarying vec3 vAt;\nvarying vec3 vWall;\nvarying float vTall;",
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          float wall = step(0.95, max(abs(vWall.x), abs(vWall.z)));
          float across = ((abs(vWall.x) > 0.5 ? vAt.z : vAt.x) + 0.36) / 0.36;
          float down = (vTall - vAt.y - 0.14) / 0.4;
          vec2 cell = abs(fract(vec2(across, down)) - 0.5);
          vec2 soft = fwidth(vec2(across, down)) + 0.02;
          vec2 inside = 1.0 - smoothstep(vec2(0.27) - soft, vec2(0.27) + soft, cell);
          float there = step(0.0, across) * step(across, 2.0) * step(0.0, down);
          there *= step(0.6, vTall) * step(floor(down) + 1.0, (vTall - 0.24) / 0.4);
          diffuseColor.rgb = mix(diffuseColor.rgb, pane, wall * there * inside.x * inside.y * 0.62);
        }`,
      );
  };
}

/** Every day of the plan as a building: weeks run left to right, Monday at the back. */
class PlanCity implements Actor {
  private blocks: InstancedMesh;
  private groundMaterial = new MeshStandardMaterial({ roughness: 0.75 });
  private ground = new Mesh(new RoundedBoxGeometry(1, 1, 1), this.groundMaterial);
  private pin = new Mesh(
    new ConeGeometry(0.62, 1.15, 4).rotateX(Math.PI),
    new MeshStandardMaterial({ roughness: 0.35 }),
  );
  /** Hops along the last days up to today. */
  private ball = new Mesh(
    new SphereGeometry(BALL, 28, 20),
    new MeshStandardMaterial({ roughness: 0.3 }),
  );
  private pane = { value: new Color() };
  private tints: Color[];
  private speeds: number[];
  private tops: number[];
  private replay: number | null;
  private pinAt: { x: number; y: number; z: number } | null = null;
  private months: ReturnType<typeof textPlane>[] = [];
  private spots: { x: number; z: number; order: number }[] = [];
  private heights: number[];
  private lifts: number[];
  private street = new Group();
  private whole = false;
  private laid = false;
  /** Weeks in the picture, and the place along the street the camera looks at. */
  private view = 0;
  private look: number | null = null;
  private weeks: number;
  private offset: number;
  private active = -1;
  private started: number | null = null;
  private repaint = true;
  private palette = new Map<string, Color>();

  private days: PlanDay[];

  constructor(root: Group, { days, replay }: CityData) {
    this.days = days;
    this.replay = replay;
    const box = new RoundedBoxGeometry(0.86, 1, 0.86, 2, 0.09).translate(0, 0.5, 0);
    this.blocks = new InstancedMesh(
      box,
      new MeshStandardMaterial({ roughness: 0.45 }),
      Math.max(1, days.length),
    );
    this.blocks.count = days.length;
    this.blocks.castShadow = this.blocks.receiveShadow = true;
    this.blocks.frustumCulled = false;
    this.offset = days[0] ? (new Date(`${days[0].day}T00:00:00Z`).getUTCDay() + 6) % 7 : 0;
    this.weeks = Math.ceil((days.length + this.offset) / 7);
    this.heights = days.map(heightOf);
    this.lifts = days.map(() => 0);
    this.speeds = days.map(() => 0);
    this.tops = days.map(() => 0);
    this.tints = days.map(() => new Color());
    addWindows(this.blocks.material as MeshStandardMaterial, this.pane);
    this.pin.castShadow = this.ball.castShadow = true;
    this.street.add(this.blocks, this.pin, this.ball);
    root.add(this.street);
  }

  update({ days, replay }: CityData) {
    this.days = days;
    this.replay = replay;
    this.repaint = true;
  }

  highlight(day: string | null) {
    this.active = day ? this.days.findIndex((d) => d.day === day) : -1;
  }

  paint(css: Css) {
    for (const name of Object.values(COLOR)) this.palette.set(name, css(name));
    this.groundMaterial.color = css("--ground");
    this.pin.material.color = css("--stage");
    this.ball.material.color = css("--star");
    this.pane.value.copy(css("--pane"));
    const ink = css("--ground-ink");
    for (const m of this.months) m.material.color.copy(ink);
    this.palette.set("ink", ink);
    this.days.forEach((d, i) => this.tints[i]!.copy(this.palette.get(COLOR[d.state])!));
    this.repaint = true;
  }

  /** Lets the colours run to where they belong; true while they are on their way. */
  private recolor(smooth: number) {
    if (!this.repaint) return false;
    let off = 0;
    this.days.forEach((d, i) => {
      const [tint, wish] = [this.tints[i]!, this.palette.get(COLOR[d.state])!];
      tint.lerp(wish, smooth);
      off = Math.max(off, Math.abs(tint.r - wish.r) + Math.abs(tint.g - wish.g));
      this.blocks.setColorAt(i, tint);
    });
    this.repaint = off > 0.004;
    if (this.blocks.instanceColor) this.blocks.instanceColor.needsUpdate = true;
    return this.repaint;
  }

  /**
   * One long street, seen from close by: the camera travels along it. The full-screen view shows
   * all of it.
   */
  layout(aspect: number) {
    if (!this.laid) this.arrange();
    const reach = this.weeks + 0.8;
    this.view = this.whole ? reach : Math.min(reach, Math.max(6.4, aspect * 6.2));
    return { width: this.view, depth: 8.4, height: FLOOR + 3.2, reach };
  }

  free(on: boolean) {
    this.whole = on;
  }

  private arrange() {
    this.laid = true;
    this.ground.scale.set(this.weeks + 0.7, FLOOR, 8.5);
    this.ground.position.set(0, FLOOR / 2, 0.1);
    this.ground.receiveShadow = this.ground.castShadow = true;
    this.street.add(this.ground);
    // A plan that starts in the last days of a month begins with the next month's name.
    const early = this.days.slice(1, 14).some((d) => d.day.endsWith("-01"));
    this.spots = this.days.map((d, i) => {
      const at = i + this.offset;
      const week = Math.floor(at / 7);
      const x = week - (this.weeks - 1) / 2;
      const z = (at % 7) - 3.5;
      if (d.day.endsWith("-01") || (i === 0 && !early)) {
        const text = textPlane(2.6, 1, { left: monthName(d.day) }, 0.78);
        text.rotation.x = -Math.PI / 2;
        text.position.set(x + 0.9, FLOOR + 0.012, 3.65);
        const ink = this.palette.get("ink");
        if (ink) text.material.color.copy(ink);
        this.months.push(text);
        this.street.add(text);
      }
      return { x, z, order: week * 26 + (at % 7) * 22 };
    });
  }

  /** Where the camera looks: to and fro around today, along with the replay, or at the middle. */
  private travel(idle: number, dt: number, today: number) {
    const room = Math.max(0, (this.weeks + 0.8 - this.view) / 2);
    const from = this.spots[this.replay ?? Math.max(0, today)]?.x ?? 0;
    const wander = this.replay === null ? Math.sin(idle * 0.24) * this.view * 0.3 - 1.5 : 1;
    const wish = this.whole ? 0 : clamp(from + wander, -room, room);
    this.look ??= wish;
    this.look += (wish - this.look) * (1 - Math.exp(-dt * 3));
    this.street.position.x = -this.look;
    return Math.abs(wish - this.look) > 0.02;
  }

  step(now: number, dt: number, idle: number): boolean {
    this.started ??= now;
    const since = now - this.started;
    let busy = since < this.weeks * 26 + 160 + RISE_MS;
    const smooth = 1 - Math.exp(-dt * 8);
    if (this.recolor(smooth)) busy = true;
    const today = this.days.findIndex((d) => d.state === "today");
    const hop = this.hop(idle, today);
    if (this.travel(idle, dt, today)) busy = true;
    const matrix = new Matrix4();
    this.days.forEach((d, i) => {
      const { x, z, order } = this.spots[i]!;
      const wish = heightOf(d);
      // A spring: a day that is finished shoots up, swings over and settles.
      this.speeds[i]! +=
        ((wish - this.heights[i]!) * 130 - this.speeds[i]! * 13) * Math.min(dt, 0.03);
      this.heights[i]! += this.speeds[i]! * Math.min(dt, 0.03);
      const up = this.active === i ? 0.55 : 0;
      this.lifts[i]! += (up - this.lifts[i]!) * smooth;
      if (
        Math.abs(wish - this.heights[i]!) +
          Math.abs(this.speeds[i]!) * 0.1 +
          Math.abs(up - this.lifts[i]!) >
        0.01
      )
        busy = true;
      const t = clamp((since - order) / RISE_MS, 0, 1);
      const rise = easeOut(t) * (1 + Math.sin(t * Math.PI) * 0.25);
      // A slow wave runs along the street; days ahead ride it higher than days gone by.
      const crest = Math.max(0, Math.sin(idle * 1.35 - x * 0.42 - z * 0.16)) ** 4;
      const ride = crest * (d.state === "ahead" ? 1.1 : 0.42) * easeOut(since / 4000);
      const dip = hop?.on === i ? hop.dip : 0;
      const own = d.state === "today" ? (Math.sin(idle * 2.4) + 1) * 0.12 : 0;
      const tall = Math.max(0.001, (this.heights[i]! - dip) * rise);
      const foot = FLOOR + this.lifts[i]! + (ride + own) * rise - 0.02;
      matrix.makeScale(1, tall, 1);
      matrix.setPosition(x, foot, z);
      this.blocks.setMatrixAt(i, matrix);
      this.tops[i] = foot + tall;
    });
    const pinned = this.replay ?? today;
    const spot = this.spots[pinned];
    this.pin.visible = !!spot;
    if (spot) {
      const drop = (1 - easeOut((since - spot.order - 500) / 900)) * 6;
      const y = this.tops[pinned]! + 1.9 + Math.sin(idle * 2.4) * 0.22;
      this.pinAt ??= { x: spot.x, y, z: spot.z };
      const quick = 1 - Math.exp(-dt * 14);
      this.pinAt.x += (spot.x - this.pinAt.x) * quick;
      this.pinAt.y += (y - this.pinAt.y) * quick;
      this.pinAt.z += (spot.z - this.pinAt.z) * quick;
      if (Math.abs(spot.x - this.pinAt.x) + Math.abs(spot.z - this.pinAt.z) > 0.02) busy = true;
      this.pin.position.set(this.pinAt.x, this.pinAt.y + drop, this.pinAt.z);
      this.pin.rotation.y = idle * 1.6;
    }
    this.moveBall(hop, easeOut((since - 1600) / 500));
    this.blocks.instanceMatrix.needsUpdate = true;
    this.blocks.boundingSphere = null;
    return busy;
  }

  /**
   * Where the ball is on its way over the roofs of the last days. It rests on today, bouncing on
   * the spot, and then starts again.
   */
  private hop(idle: number, today: number) {
    if (this.replay !== null || today < 1) return null;
    const first = Math.max(0, today - TRAIL);
    const steps = today - first;
    const at = idle % (steps * HOP + REST);
    const step = Math.min(steps, Math.floor(at / HOP));
    const resting = step === steps;
    const part = resting ? ((at - steps * HOP) / (REST / 5)) % 1 : (at / HOP) % 1;
    const left = steps * HOP + REST - at;
    return {
      on: first + step,
      to: resting ? today : first + step + 1,
      part,
      // The roof gives way under it for a moment.
      dip: part < 0.3 ? Math.sin((part / 0.3) * Math.PI) * 0.2 : 0,
      size: Math.min(1, at / 0.3, left / 0.3),
    };
  }

  private moveBall(hop: ReturnType<PlanCity["hop"]>, there: number) {
    this.ball.visible = !!hop && there > 0;
    if (!hop) return;
    const { on, to, part } = hop;
    const [a, b] = [this.spots[on]!, this.spots[to]!];
    const low = this.tops[on]! + (this.tops[to]! - this.tops[on]!) * part;
    const arch = (on === to ? 0.9 : 1 + Math.hypot(a.x - b.x, a.z - b.z) * 0.22) * 4;
    const t = on === to ? part : easeInOut(part) * 0.4 + part * 0.6;
    this.ball.position.set(
      a.x + (b.x - a.x) * t,
      low + BALL + arch * part * (1 - part),
      a.z + (b.z - a.z) * t,
    );
    // Squashed on landing, stretched in flight.
    const squash = part < 0.18 ? 0.72 + (part / 0.18) * 0.28 : 1 + Math.sin(part * Math.PI) * 0.1;
    const size = Math.max(0.0001, hop.size * there);
    this.ball.scale.set(size / Math.sqrt(squash), size * squash, size / Math.sqrt(squash));
  }

  pick(ray: Raycaster) {
    const hit = ray.intersectObject(this.blocks, false)[0];
    return hit?.instanceId === undefined ? null : (this.days[hit.instanceId]?.day ?? null);
  }

  dispose() {
    for (const m of this.months) m.userData.free();
    for (const mesh of [this.blocks, this.ground, this.pin, this.ball]) {
      mesh.geometry.dispose();
      (mesh.material as MeshStandardMaterial).dispose();
    }
    this.blocks.dispose();
  }
}

export default function PlanCityScene(props: SceneProps<CityData>) {
  const { data, active, onActive } = props;
  const key = `${data.days[0]?.day}|${data.days.length}`;
  const { host, act } = useStage(
    (root) => new PlanCity(root, data),
    key,
    { yaw: -0.3, sway: 0.3, period: 17, pitch: 0.42, crane: 0.1 },
    props,
  );
  useEffect(() => act((city) => city.update(data)), [act, data]);
  useEffect(() => act((city) => city.highlight(active)), [act, active]);
  return (
    <div
      ref={host}
      aria-hidden="true"
      onPointerLeave={() => onActive(null)}
      className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
    />
  );
}

import { useEffect } from "react";
import {
  Color,
  ConeGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Raycaster,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import type { PlanDay } from "@/lib/plan-days";
import { clamp, easeOut, type Actor, type Css } from "./engine";
import type { SceneProps } from "./Stage3D";
import { textPlane } from "./text";
import { useStage } from "./useStage";

const FLOOR = 0.5;
const GAP_ROWS = 1.9;
const RISE_MS = 900;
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

/** Every day of the plan as a building: weeks run left to right, Monday at the back. */
class PlanCity implements Actor {
  private blocks: InstancedMesh;
  private ground = new Mesh(new RoundedBoxGeometry(1, 1, 1), new MeshStandardMaterial());
  private grounds: Mesh[] = [];
  private pin = new Mesh(
    new ConeGeometry(0.62, 1.15, 4).rotateX(Math.PI),
    new MeshStandardMaterial({ roughness: 0.35 }),
  );
  private months: ReturnType<typeof textPlane>[] = [];
  private spots: { x: number; z: number; order: number }[] = [];
  private heights: number[];
  private lifts: number[];
  private rows = 0;
  private weeks: number;
  private offset: number;
  private active = -1;
  private started: number | null = null;
  private palette = new Map<string, Color>();
  private groundMaterial = new MeshStandardMaterial({ roughness: 0.75 });

  constructor(
    private root: Group,
    private days: PlanDay[],
  ) {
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
    this.pin.castShadow = true;
    root.add(this.blocks, this.pin);
  }

  update(days: PlanDay[]) {
    this.days = days;
    this.recolor();
  }

  highlight(day: string | null) {
    this.active = day ? this.days.findIndex((d) => d.day === day) : -1;
  }

  paint(css: Css) {
    for (const name of Object.values(COLOR)) this.palette.set(name, css(name));
    this.groundMaterial.color = css("--ground");
    this.pin.material.color = css("--stage");
    const ink = css("--ground-ink");
    for (const m of this.months) m.material.color.copy(ink);
    this.palette.set("ink", ink);
    this.recolor();
  }

  private recolor() {
    if (!this.palette.size) return;
    this.days.forEach((d, i) => this.blocks.setColorAt(i, this.palette.get(COLOR[d.state])!));
    if (this.blocks.instanceColor) this.blocks.instanceColor.needsUpdate = true;
  }

  /** One long street on a wide canvas; two halves behind each other on a narrow one. */
  layout(aspect: number) {
    const rows = aspect < 1.9 ? 2 : 1;
    if (rows !== this.rows) this.arrange(rows);
    const perRow = Math.ceil(this.weeks / rows);
    return {
      width: perRow + 0.8,
      depth: rows * 7 + (rows - 1) * GAP_ROWS + 2.2,
      height: FLOOR + 2.2,
    };
  }

  private arrange(rows: number) {
    this.rows = rows;
    const perRow = Math.ceil(this.weeks / rows);
    const pitch = 7 + GAP_ROWS;
    const front = (row: number) => (row - (rows - 1) / 2) * pitch - 0.5;
    for (const g of this.grounds) this.root.remove(g);
    this.grounds = Array.from({ length: rows }, (_, row) => {
      const g = new Mesh(this.ground.geometry, this.groundMaterial);
      g.scale.set(perRow + 0.7, FLOOR, 8.5);
      g.position.set(0, FLOOR / 2, front(row) + 0.6);
      g.receiveShadow = g.castShadow = true;
      this.root.add(g);
      return g;
    });
    for (const m of this.months) {
      this.root.remove(m);
      m.userData.free();
    }
    this.months = [];
    // A plan that starts in the last days of a month begins with the next month's name.
    const early = this.days.slice(1, 14).some((d) => d.day.endsWith("-01"));
    this.spots = this.days.map((d, i) => {
      const at = i + this.offset;
      const week = Math.floor(at / 7);
      const row = Math.floor(week / perRow);
      const x = (week % perRow) - (perRow - 1) / 2;
      const z = front(row) + (at % 7) - 3;
      if (d.day.endsWith("-01") || (i === 0 && !early)) {
        const text = textPlane(2.6, 1, { left: monthName(d.day) }, 0.78);
        text.rotation.x = -Math.PI / 2;
        text.position.set(x + 0.9, FLOOR + 0.012, front(row) + 4.15);
        const ink = this.palette.get("ink");
        if (ink) text.material.color.copy(ink);
        this.months.push(text);
        this.root.add(text);
      }
      return { x, z, order: week * 26 + (at % 7) * 22 };
    });
  }

  step(now: number, dt: number, idle: number): boolean {
    this.started ??= now;
    const since = now - this.started;
    let busy = since < this.weeks * 26 + 160 + RISE_MS;
    const smooth = 1 - Math.exp(-dt * 8);
    const matrix = new Matrix4();
    this.days.forEach((d, i) => {
      const { x, z, order } = this.spots[i]!;
      const wish = heightOf(d);
      this.heights[i]! += (wish - this.heights[i]!) * smooth;
      const up = this.active === i ? 0.55 : 0;
      this.lifts[i]! += (up - this.lifts[i]!) * smooth;
      if (Math.abs(wish - this.heights[i]!) + Math.abs(up - this.lifts[i]!) > 0.01) busy = true;
      const t = clamp((since - order) / RISE_MS, 0, 1);
      const rise = easeOut(t) * (1 + Math.sin(t * Math.PI) * 0.25);
      // A slow wave runs along the street; days ahead ride it higher than days gone by.
      const crest = Math.max(0, Math.sin(idle * 1.35 - x * 0.42 - z * 0.16)) ** 4;
      const ride = crest * (d.state === "ahead" ? 0.85 : 0.3) * easeOut(since / 4000);
      const own = d.state === "today" ? (Math.sin(idle * 2.4) + 1) * 0.12 : 0;
      matrix.makeScale(1, Math.max(0.001, this.heights[i]! * rise), 1);
      matrix.setPosition(x, FLOOR + this.lifts[i]! + (ride + own) * rise - 0.02, z);
      this.blocks.setMatrixAt(i, matrix);
      if (d.state === "today") {
        this.pin.position.set(x, FLOOR + this.heights[i]! + own * 2.4 + 1.15 + (1 - rise) * 5, z);
        this.pin.rotation.y = idle * 1.6;
      }
    });
    this.pin.visible = this.days.some((d) => d.state === "today");
    this.blocks.instanceMatrix.needsUpdate = true;
    this.blocks.boundingSphere = null;
    return busy;
  }

  pick(ray: Raycaster) {
    const hit = ray.intersectObject(this.blocks, false)[0];
    return hit?.instanceId === undefined ? null : (this.days[hit.instanceId]?.day ?? null);
  }

  dispose() {
    for (const m of this.months) m.userData.free();
    for (const mesh of [this.blocks, this.ground, this.pin]) {
      mesh.geometry.dispose();
      (mesh.material as MeshStandardMaterial).dispose();
    }
    this.groundMaterial.dispose();
    this.blocks.dispose();
  }
}

export default function PlanCityScene(props: SceneProps<PlanDay[]>) {
  const { data, active, onActive } = props;
  const key = `${data[0]?.day}|${data.length}`;
  const { host, act } = useStage(
    (root) => new PlanCity(root, data),
    key,
    { yaw: -0.24, sway: 0.18, period: 14, pitch: 0.47 },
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

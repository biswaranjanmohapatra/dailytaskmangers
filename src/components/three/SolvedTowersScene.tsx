import { useEffect } from "react";
import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Raycaster,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { BASE, SPACING, blockCount, type Tower } from "@/components/coding/blocks";
import { bounceOut, clamp, type Actor, type Css } from "./engine";
import type { SceneProps } from "./Stage3D";
import { textPlane } from "./text";
import { useStage } from "./useStage";

export type TowerData = { towers: Tower[]; per: number };

const FLOOR = 1.15;
const PLATE = BASE + 1.1;
const DROP_MS = 820;
const LAYER_MS = 75;

/** One block per solved problem (or per `per` problems), dropped layer by layer. */
class SolvedTowers implements Actor {
  private box = new RoundedBoxGeometry(0.93, 0.93, 0.93, 2, 0.09);
  private plate = new RoundedBoxGeometry(PLATE, FLOOR, PLATE, 3, 0.16);
  private towers;
  private layers: number;
  private started: number | null = null;
  private back = new Color();
  private active: string | null = null;

  constructor(root: Group, { towers, per }: TowerData) {
    this.layers = 1;
    this.towers = towers.map((t, i) => {
      const blocks = blockCount(t.count, per);
      const layers = Math.ceil(blocks / (BASE * BASE));
      this.layers = Math.max(this.layers, layers);
      const group = new Group();
      group.position.x = (i - (towers.length - 1) / 2) * SPACING;
      const mesh = new InstancedMesh(
        this.box,
        new MeshStandardMaterial({ roughness: 0.45 }),
        Math.max(1, blocks),
      );
      mesh.count = blocks;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      const base = new Mesh(this.plate, new MeshStandardMaterial({ roughness: 0.7 }));
      base.position.y = FLOOR / 2;
      base.castShadow = base.receiveShadow = true;
      const short = t.label.replace("LeetCode ", "");
      const text = textPlane(PLATE - 0.6, FLOOR * 0.8, { left: short, right: `${t.count}` }, 0.6);
      text.position.set(0, FLOOR / 2, PLATE / 2 + 0.01);
      mesh.userData["id"] = base.userData["id"] = t.id;
      group.add(base, text, mesh);
      root.add(group);
      return { ...t, group, mesh, base, text, lift: 0, dim: 0, tint: new Color() };
    });
  }

  highlight(id: string | null) {
    this.active = id;
  }

  paint(css: Css) {
    this.back = css("--plate");
    for (const t of this.towers) {
      t.tint = css(t.color);
      t.base.material.color = css("--ground");
      t.text.material.color = css("--ground-ink");
    }
  }

  layout() {
    return {
      width: (this.towers.length - 1) * SPACING + PLATE,
      depth: PLATE,
      height: FLOOR + this.layers + 1,
    };
  }

  step(now: number, dt: number, idle: number): boolean {
    this.started ??= now;
    const since = now - this.started;
    let busy = since < this.layers * LAYER_MS + this.towers.length * 120 + DROP_MS;
    const smooth = 1 - Math.exp(-dt * 9);
    const matrix = new Matrix4();
    const span = this.towers.length * SPACING;
    // Every few seconds a wave walks through the towers and lifts their layers apart.
    const crest = ((idle * 5) % (span + 22)) - span / 2 - 3;
    this.towers.forEach((t, i) => {
      const lift = this.active === t.id ? 1 : 0;
      const dim = this.active && !lift ? 1 : 0;
      t.lift += (lift - t.lift) * smooth;
      t.dim += (dim - t.dim) * smooth;
      if (Math.abs(lift - t.lift) + Math.abs(dim - t.dim) > 0.01) busy = true;
      t.mesh.material.color.copy(t.tint).lerp(this.back, t.dim * 0.7);
      const { mesh, group } = t;
      for (let n = 0; n < mesh.count; n++) {
        const layer = Math.floor(n / (BASE * BASE));
        const at = n % (BASE * BASE);
        const x = (at % BASE) - (BASE - 1) / 2;
        const z = Math.floor(at / BASE) - (BASE - 1) / 2;
        const arrive = clamp((since - layer * LAYER_MS - i * 120) / DROP_MS, 0, 1);
        const wave = Math.exp(-(((group.position.x + x - crest) / 2.1) ** 2));
        const gap = wave * 0.34 + t.lift * 0.2;
        const size = arrive ? 1 : 0.0001;
        matrix.makeScale(size, size, size);
        matrix.setPosition(
          x * (1 + t.lift * 0.08 + wave * 0.1),
          FLOOR + 0.49 + layer * (1 + gap) + wave * 0.5 + (1 - bounceOut(arrive)) * 9,
          z * (1 + t.lift * 0.08 + wave * 0.1),
        );
        mesh.setMatrixAt(n, matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null;
    });
    return busy;
  }

  pick(ray: Raycaster) {
    const hit = ray.intersectObjects(
      this.towers.flatMap((t) => [t.mesh, t.base]),
      false,
    )[0];
    return hit ? String(hit.object.userData["id"]) : null;
  }

  dispose() {
    for (const t of this.towers) {
      t.text.userData.free();
      t.base.material.dispose();
      t.mesh.material.dispose();
      t.mesh.dispose();
    }
    this.box.dispose();
    this.plate.dispose();
  }
}

export default function SolvedTowersScene(props: SceneProps<TowerData>) {
  const { data, active, onActive } = props;
  const key = `${data.per}|${data.towers.map((t) => `${t.id}:${t.count}:${t.color}`).join("|")}`;
  const { host, act } = useStage(
    (root) => new SolvedTowers(root, data),
    key,
    { yaw: -0.42, sway: 0.5, period: 14, pitch: 0.36, crane: 0.12 },
    props,
  );
  useEffect(() => act((towers) => towers.highlight(active)), [act, active, key]);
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

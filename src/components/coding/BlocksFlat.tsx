import { BASE, SPACING, blockCount, type Tower } from "./blocks";

const U = 11; // one block in drawing units
const COS = Math.cos(Math.PI / 6);

/**
 * The same blocks as a still drawing. Shown until WebGL is ready, and instead of it with reduced
 * motion, without WebGL and on weak devices.
 */
export function BlocksFlat({
  towers,
  per,
  active,
}: {
  towers: Tower[];
  per: number;
  active: string | null;
}) {
  const layersOf = (t: Tower) => Math.ceil(blockCount(t.count, per) / (BASE * BASE));
  const top = Math.max(1, ...towers.map(layersOf));
  const step = SPACING * U * 1.55;
  const width = towers.length * step;
  const height = (top + BASE + 1) * U;
  /** Iso projection around a tower's base centre. */
  const point = (cx: number, x: number, y: number, z: number) =>
    `${(cx + (x - y) * COS * U).toFixed(1)},${(height - BASE * U * 0.5 - U * 0.4 + (x + y) * 0.5 * U - z * U).toFixed(1)}`;
  const h = BASE / 2;
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-full w-full"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
    >
      {towers.map((t, i) => {
        const cx = step * (i + 0.5);
        const blocks = blockCount(t.count, per);
        // Whole rows of a layer as one piece, then the row that is only partly filled before it.
        const pieces: { z: number; y0: number; y1: number; x1: number }[] = [];
        for (let z = 0; z * BASE * BASE < blocks; z++) {
          const left = Math.min(BASE * BASE, blocks - z * BASE * BASE);
          const rows = Math.floor(left / BASE);
          if (rows) pieces.push({ z, y0: -h, y1: rows - h, x1: h });
          if (left % BASE)
            pieces.push({ z, y0: rows - h, y1: rows - h + 1, x1: (left % BASE) - h });
        }
        const seams = ({ z, y0, y1, x1 }: (typeof pieces)[number]) => {
          const line = (...points: string[]) => `M${points.join("L")}`;
          let d = "";
          for (let x = -h + 1; x < x1; x++)
            d += line(point(cx, x, y0, z + 1), point(cx, x, y1, z + 1), point(cx, x, y1, z));
          for (let y = y0 + 1; y < y1; y++)
            d += line(point(cx, -h, y, z + 1), point(cx, x1, y, z + 1), point(cx, x1, y, z));
          return d;
        };
        return (
          <g
            key={t.id}
            opacity={active && active !== t.id ? 0.3 : 1}
            style={{ transition: "opacity 0.15s" }}
          >
            <polygon
              points={[
                point(cx, -h, -h, 0),
                point(cx, h, -h, 0),
                point(cx, h, h, 0),
                point(cx, -h, h, 0),
              ].join(" ")}
              fill="var(--muted)"
            />
            {pieces.map((piece) => {
              const { z, y0, y1, x1 } = piece;
              return (
                <g
                  key={`${z} ${y0}`}
                  fill={`var(${t.color})`}
                  stroke="var(--card)"
                  strokeWidth={0.5}
                >
                  <polygon
                    points={[
                      point(cx, -h, y1, z),
                      point(cx, x1, y1, z),
                      point(cx, x1, y1, z + 1),
                      point(cx, -h, y1, z + 1),
                    ].join(" ")}
                    style={{ filter: "brightness(0.82)" }}
                  />
                  <polygon
                    points={[
                      point(cx, x1, y0, z),
                      point(cx, x1, y1, z),
                      point(cx, x1, y1, z + 1),
                      point(cx, x1, y0, z + 1),
                    ].join(" ")}
                    style={{ filter: "brightness(0.66)" }}
                  />
                  <polygon
                    points={[
                      point(cx, -h, y0, z + 1),
                      point(cx, x1, y0, z + 1),
                      point(cx, x1, y1, z + 1),
                      point(cx, -h, y1, z + 1),
                    ].join(" ")}
                  />
                  <path d={seams(piece)} fill="none" />
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

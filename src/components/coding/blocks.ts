/** Layout shared by the WebGL blocks and their flat drawing. */
export type Tower = {
  id: string;
  label: string;
  count: number;
  /** CSS variable holding the colour. */
  color: string;
};

/** Blocks along each side of a tower's base. */
export const BASE = 4;
const PER_LAYER = BASE * BASE;
const MAX_LAYERS = 14;

/** How many problems one block stands for, so that the tallest tower stays a readable height. */
export function problemsPerBlock(towers: Tower[]): number {
  const most = Math.max(0, ...towers.map((t) => t.count));
  return [1, 2, 5, 10, 20, 50, 100].find((n) => most / n <= PER_LAYER * MAX_LAYERS) ?? 200;
}

export const blockCount = (count: number, per: number) => Math.ceil(count / per);

/** Distance between two tower centres, in blocks. */
export const SPACING = 5.75;

import { describe, expect, it } from "vitest";
import { blankImage, coverage, fillPath, polygons } from "./raster.ts";

type Point = readonly [number, number];

const square = (x0: number, y0: number, x1: number, y1: number): Point[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

const rounded = (cover: Float64Array) => [...cover].map((v) => Math.round(v * 1e6) / 1e6);

/** The arc's points after the start, checked to lie on the ellipse. */
function arc(d: string, centre: Point, radii: Point): Point[] {
  const [shape = []] = polygons(d);
  const points = shape.slice(1);
  for (const [x, y] of points) {
    expect(((x - centre[0]) / radii[0]) ** 2 + ((y - centre[1]) / radii[1]) ** 2).toBeCloseTo(1, 6);
  }
  // No line is longer than a 24th of a quarter turn on the larger radius.
  const longest = (Math.PI / 2 / 24) * Math.max(...radii) * 1.01;
  for (const [i, [x, y]] of shape.slice(1).entries()) {
    const [px, py] = shape[i] ?? [0, 0];
    expect(Math.hypot(x - px, y - py)).toBeLessThan(longest);
  }
  return points;
}

describe("polygons", () => {
  it("reads lines", () => {
    expect(polygons("M1,2L3,4H5V6Z")).toEqual([
      [
        [1, 2],
        [3, 4],
        [5, 4],
        [5, 6],
      ],
    ]);
    expect(polygons("")).toEqual([]);
  });

  it("starts at the origin", () => {
    expect(polygons("H2V3")).toEqual([
      [
        [0, 0],
        [2, 0],
        [2, 3],
      ],
    ]);
  });

  it("splits subpaths", () => {
    expect(polygons("M0,0H1M2,2V3")).toEqual([
      [
        [0, 0],
        [1, 0],
      ],
      [
        [2, 2],
        [2, 3],
      ],
    ]);
  });

  it("reads every way of writing a number", () => {
    expect(polygons("M-1.5,.75L10.25 2L3-4")).toEqual([
      [
        [-1.5, 0.75],
        [10.25, 2],
        [3, -4],
      ],
    ]);
  });
});

describe("polygons, continued", () => {
  it("starts a new subpath at the start after Z", () => {
    expect(polygons("M1,1H3V3ZV2H5ZH0")).toEqual([
      [
        [1, 1],
        [3, 1],
        [3, 3],
      ],
      [
        [1, 1],
        [1, 2],
        [5, 2],
      ],
      [
        [1, 1],
        [0, 1],
      ],
    ]);
    expect(polygons("M1,1H2ZZM4,4ZV5")).toEqual([
      [
        [1, 1],
        [2, 1],
      ],
      [[4, 4]],
      [
        [4, 4],
        [4, 5],
      ],
    ]);
  });

  it("refuses what it can't read", () => {
    expect(() => polygons("M1")).toThrow("path data: expected a number in M1");
    expect(() => polygons("MA")).toThrow("path data: expected a number in MA");
    expect(() => polygons("M0,0Q1,1")).toThrow("path data: Q isn't supported");
    expect(() => polygons("m1,1")).toThrow("path data: m isn't supported");
    expect(() => polygons("M0,0A1,1 30 0 1 2,0")).toThrow("path data: rotated arcs aren't supported");
  });
});

describe("arcs", () => {
  it("draw half an ellipse either way round", () => {
    const over = arc("M0,0A2,1 0 0 1 4,0", [2, 0], [2, 1]);
    expect(over).toHaveLength(48);
    expect(over[23]?.[0]).toBeCloseTo(2, 9);
    expect(over[23]?.[1]).toBeCloseTo(-1, 9);
    expect(over.at(-1)).toEqual([4, 0]);
    const under = arc("M0,0A2,1 0 1 0 4,0", [2, 0], [2, 1]);
    expect(under[23]?.[1]).toBeCloseTo(1, 6);
  });

  it("pick the centre from the flags", () => {
    expect(arc("M0,10A10,10 0 0 1 10,0", [10, 10], [10, 10])).toHaveLength(24);
    expect(arc("M0,10A10,10 0 1 1 10,0", [0, 0], [10, 10])).toHaveLength(72);
    expect(arc("M0,10A10,10 0 0 0 10,0", [0, 0], [10, 10])).toHaveLength(24);
    expect(arc("M0,10A10,10 0 1 0 10,0", [10, 10], [10, 10])).toHaveLength(72);
  });

  it("go the short way on an ellipse", () => {
    const points = arc("M5,0A5,7 0 0 0 0,7", [5, 7], [5, 7]);
    expect(points).toHaveLength(24);
    // Anticlockwise on screen from the top: through the upper left.
    expect(points[11]?.[0]).toBeLessThan(2.5);
    expect(points[11]?.[1]).toBeLessThan(3.5);
  });
});

describe("arcs, continued", () => {
  it("start and end anywhere on the ellipse", () => {
    const y = Math.sqrt(3);
    expect(arc(`M2,${y}A4,2 0 0 1 -2,${y}`, [0, 0], [4, 2])).toHaveLength(16);
    expect(arc(`M2,${y}A4,2 0 0 0 -2,${y}`, [0, 2 * y], [4, 2])).toHaveLength(16);
  });

  it("grow radii that can't reach the end", () => {
    expect(arc("M0,0A1,1 0 0 1 4,0", [2, 0], [2, 2])).toHaveLength(48);
    expect(arc("M0,0A1,1 0 0 1 4,4", [2, 2], [Math.SQRT2 * 2, Math.SQRT2 * 2])).toHaveLength(48);
  });
});

describe("coverage", () => {
  it("fills whole pixels", () => {
    expect(rounded(coverage([square(1, 1, 3, 3)], 4, 4))).toEqual([
      0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0,
    ]);
  });

  it("measures parts of pixels across", () => {
    expect(rounded(coverage([square(0.5, 0, 2, 1)], 3, 1))).toEqual([0.5, 1, 0]);
    expect(rounded(coverage([square(0.25, 0, 2.75, 1)], 3, 1))).toEqual([0.75, 1, 0.75]);
    expect(rounded(coverage([square(1.25, 0, 1.75, 1)], 3, 1))).toEqual([0, 0.5, 0]);
  });

  it("samples five rows down each pixel", () => {
    expect(rounded(coverage([square(0, 0, 1, 0.5)], 1, 1))).toEqual([0.4]);
    // Sub-rows sit at 0.1, 0.3, … : a top edge on one takes it, a bottom edge doesn't.
    expect(rounded(coverage([square(0, 0.1, 1, 0.3)], 1, 1))).toEqual([0.2]);
    expect(rounded(coverage([square(0, 1.1, 1, 1.7)], 1, 2))).toEqual([0, 0.6]);
  });

  it("clips to the image", () => {
    expect(rounded(coverage([square(-2, 0, 1, 1)], 3, 1))).toEqual([1, 0, 0]);
    expect(rounded(coverage([square(2.5, 0, 9, 1)], 3, 2))).toEqual([0, 0, 0.5, 0, 0, 0]);
    expect(rounded(coverage([square(-3, 0, -1, 1)], 3, 1))).toEqual([0, 0, 0]);
    expect(rounded(coverage([square(4, 0, 9, 1)], 3, 1))).toEqual([0, 0, 0]);
  });

  it("follows slanted edges", () => {
    const triangle: Point[] = [
      [0, 1],
      [2, 1],
      [0, 3],
    ];
    expect(rounded(coverage([triangle], 2, 4))).toEqual([0, 0, 1, 0.5, 0.5, 0, 0, 0]);
  });

  it("uses the nonzero rule", () => {
    const overlap = [square(0, 0, 2, 1), square(1, 0, 3, 1)];
    expect(rounded(coverage(overlap, 4, 1))).toEqual([1, 1, 1, 0]);
    const hole = [square(0, 0, 3, 1), square(1, 0, 2, 1).toReversed()];
    expect(rounded(coverage(hole, 3, 1))).toEqual([1, 0, 1]);
  });
});

describe("images", () => {
  it("start in one colour", () => {
    expect([...blankImage(2, 1, "#102030").rgb]).toEqual([16, 32, 48, 16, 32, 48]);
  });

  it("blend a path in by its coverage", () => {
    const image = blankImage(4, 2, "#204060");
    fillPath(image, "M0,0H1V0.25H0Z", { scale: 2, x: 1, y: 0.5 }, "#ffffff");
    expect(image.width).toBe(4);
    expect(image.height).toBe(2);
    // Covers x 1 to 3 and y 0.5 to 1: three sub-rows of five on the top row.
    const mid = [Math.round(32 + 223 * 0.6), Math.round(64 + 191 * 0.6), Math.round(96 + 159 * 0.6)];
    const bg = [32, 64, 96];
    expect([...image.rgb]).toEqual([bg, mid, mid, bg, bg, bg, bg, bg].flat());
  });
});

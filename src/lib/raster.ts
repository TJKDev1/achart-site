// Draws SVG path data into an RGB image, so the build can make the PNGs the web needs (the Open
// Graph image, the Apple touch icon) from the brand's SVG files without a dependency. It reads
// the commands the brand files use, M, L, H, V, A and Z in absolute form, and fills with the
// nonzero rule, as browsers do by default.
import { parseHex } from "./contrast.ts";

type Point = readonly [number, number];

export interface Image {
  readonly width: number;
  readonly height: number;
  /** Three bytes per pixel, rows top to bottom. */
  readonly rgb: Uint8Array;
}

export function blankImage(width: number, height: number, colour: string): Image {
  const rgb = new Uint8Array(width * height * 3);
  const [r, g, b] = parseHex(colour);
  for (let i = 0; i < rgb.length; i += 3) rgb.set([r, g, b], i);
  return { width, height, rgb };
}

/** Lines per arc, per quarter turn: enough that no chord strays half a pixel at 200 px radius. */
const arcSteps = 24;

// The SVG arc's centre form (SVG 2, appendix B.2.4) for an unrotated ellipse, as a polyline
// that ends exactly on `to`.
function arc(from: Point, to: Point, radii: Point, large: boolean, sweep: boolean): Point[] {
  const [x1, y1] = from;
  const [x2, y2] = to;
  const hx = (x1 - x2) / 2;
  const hy = (y1 - y2) / 2;
  // Radii too small to reach the end point grow until they do.
  const grow = Math.sqrt(Math.max(1, (hx / radii[0]) ** 2 + (hy / radii[1]) ** 2));
  const rx = radii[0] * grow;
  const ry = radii[1] * grow;
  const num = rx ** 2 * ry ** 2 - rx ** 2 * hy ** 2 - ry ** 2 * hx ** 2;
  const den = rx ** 2 * hy ** 2 + ry ** 2 * hx ** 2;
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num / den));
  const cx = (k * rx * hy) / ry + (x1 + x2) / 2;
  const cy = (-k * ry * hx) / rx + (y1 + y2) / 2;
  const start = Math.atan2((y1 - cy) / ry, (x1 - cx) / rx);
  let turn = Math.atan2((y2 - cy) / ry, (x2 - cx) / rx) - start;
  // Stryker disable EqualityOperator: the turn is never 0, as the ends differ
  if (sweep && turn < 0) turn += 2 * Math.PI;
  else if (!sweep && turn > 0) turn -= 2 * Math.PI;
  // Stryker restore EqualityOperator
  const steps = Math.round((Math.abs(turn) / (Math.PI / 2)) * arcSteps);
  const points: Point[] = [];
  for (let i = 1; i < steps; i++) {
    const angle = start + (turn * i) / steps;
    points.push([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)]);
  }
  points.push(to);
  return points;
}

/** An arc command's points: reads its arguments with `num`, from the pen at `from`. */
function arcCommand(from: Point, num: () => number): Point[] {
  const radii: Point = [num(), num()];
  if (num() !== 0) throw new RangeError("path data: rotated arcs aren't supported");
  const large = num() === 1;
  const sweep = num() === 1;
  return arc(from, [num(), num()], radii, large, sweep);
}

/** Collects subpaths as polygons, the way SVG's M, L and Z build them. */
class Subpaths {
  readonly shapes: Point[][] = [];
  pen: Point = [0, 0];
  private shape: Point[] = [];
  /** Where the current subpath started: Z goes back there. */
  private start: Point = this.pen;

  moveTo(point: Point): void {
    this.end();
    this.shape = [point];
    this.pen = point;
    this.start = point;
  }

  /** After Z without M, the next line starts a new subpath at the pen, as in SVG. */
  lineTo(point: Point): void {
    if (this.shape.length === 0) this.moveTo(this.pen);
    this.shape.push(point);
    this.pen = point;
  }

  closePath(): void {
    this.end();
    this.pen = this.start;
  }

  /** Ends the current subpath, if it has a point. */
  end(): void {
    if (this.shape.length > 0) this.shapes.push(this.shape);
    this.shape = [];
  }
}

/** Path data as closed polygons, one per subpath. */
export function polygons(d: string): Point[][] {
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)/gu) ?? [];
  let at = 0;
  const num = () => {
    // A command letter or the end of the data is NaN.
    const value = Number(tokens[at++]);
    if (Number.isNaN(value)) throw new TypeError(`path data: expected a number in ${d}`);
    return value;
  };
  const path = new Subpaths();
  while (at < tokens.length) {
    const command = String(tokens[at++]);
    switch (command) {
      case "M":
        path.moveTo([num(), num()]);
        break;
      case "L":
        path.lineTo([num(), num()]);
        break;
      case "H":
        path.lineTo([num(), path.pen[1]]);
        break;
      case "V":
        path.lineTo([path.pen[0], num()]);
        break;
      case "A":
        for (const point of arcCommand(path.pen, num)) path.lineTo(point);
        break;
      case "Z":
        path.closePath();
        break;
      default:
        throw new Error(`path data: ${command} isn't supported`);
    }
  }
  path.end();
  return path.shapes;
}

/** Sub-rows per pixel row; each pixel's coverage across a row is exact. */
const rows = 5;

type Edge = readonly [Point, Point];

/** Where a sub-row at `y` crosses the edges, left to right, and which way each edge runs. */
function crossings(edges: readonly Edge[], y: number): Array<{ x: number; dir: number }> {
  const hits: Array<{ x: number; dir: number }> = [];
  for (const [[x0, y0], [x1, y1]] of edges) {
    if ((y0 <= y && y < y1) || (y1 <= y && y < y0)) {
      const x = x0 + ((y - y0) * (x1 - x0)) / (y1 - y0);
      // Stryker disable next-line EqualityOperator: flat edges never get here, and flipping every direction leaves the zeros where they are
      hits.push({ x, dir: y1 > y0 ? 1 : -1 });
    }
  }
  return hits.toSorted((a, b) => a.x - b.x);
}

/** Adds a stretch from `left` to `right` on one sub-row of `row`, each pixel by how much it covers. */
function addSpan(cover: Float64Array, width: number, row: number, left: number, right: number): void {
  const add = (i: number, amount: number) => {
    cover[i] = (cover[i] ?? 0) + amount / rows;
  };
  const a = Math.max(0, left);
  const b = Math.min(width, right);
  // Stryker disable next-line EqualityOperator: an empty stretch adds nothing either way
  if (a >= b) return;
  const base = row * width;
  const first = Math.floor(a);
  const last = Math.floor(b);
  if (first === last) {
    add(base + first, b - a);
    return;
  }
  add(base + first, first + 1 - a);
  for (let x = first + 1; x < last; x++) add(base + x, 1);
  // At the right edge this adds 0 to the next row's first pixel, or past the end, which a typed
  // array ignores.
  add(base + last, b - last);
}

/**
 * How much of each pixel the polygons cover, from 0 to 1, row by row. Each sub-row adds the
 * stretches where the winding number isn't zero.
 */
export function coverage(shapes: readonly Point[][], width: number, height: number): Float64Array {
  const cover = new Float64Array(width * height);
  const edges = shapes.flatMap((shape) => shape.map((a, i): Edge => [a, shape[(i + 1) % shape.length] ?? a]));
  // Stryker disable next-line EqualityOperator: a row past the last lands past the end, which a typed array ignores
  for (let row = 0; row < height; row++) {
    for (let sub = 0; sub < rows; sub++) {
      // A stretch runs from where the winding number leaves zero to where it comes back.
      let winding = 0;
      let from = 0;
      for (const hit of crossings(edges, row + (sub + 0.5) / rows)) {
        if (winding === 0) from = hit.x;
        // Stryker disable next-line AssignmentOperator: as above, the zeros don't move
        winding += hit.dir;
        if (winding === 0) addSpan(cover, width, row, from, hit.x);
      }
    }
  }
  return cover;
}

/** Where a path's units land: scaled by `scale`, then moved by `x` and `y` pixels. */
export interface Placement {
  scale: number;
  x: number;
  y: number;
}

/** Fills the path data `d`, placed by `at`, in `colour` over what's already drawn. */
export function fillPath(image: Image, d: string, at: Placement, colour: string): void {
  const shapes = polygons(d).map((shape) =>
    shape.map(([x, y]): Point => [x * at.scale + at.x, y * at.scale + at.y]),
  );
  const cover = coverage(shapes, image.width, image.height);
  const ink = parseHex(colour);
  for (const [i, amount] of cover.entries()) {
    // Stretches on one sub-row never overlap, so `amount` is at most 1.
    for (const [c, value] of ink.entries()) {
      const at3 = i * 3 + c;
      const under = image.rgb[at3] ?? 0;
      image.rgb[at3] = Math.round(under + (value - under) * amount);
    }
  }
}

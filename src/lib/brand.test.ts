import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import mark from "../brand/mark.svg?raw";
import wordmark from "../brand/wordmark.svg?raw";
import { drawingOf, ogImage, tabIcon, touchIcon } from "./brand.ts";
import { parseHex } from "./contrast.ts";
import { brandTeal, resolveTheme } from "./theme/resolve.ts";

/** The pixels of one of encodePng's images, as [r, g, b] per pixel, rows in order. */
function pixels(png: Uint8Array, width: number): number[][] {
  const idat = png.subarray(8 + 25 + 8, png.length - 12 - 4);
  const raw = inflateSync(idat);
  const out: number[][] = [];
  for (let at = 0; at < raw.length; at += width * 3 + 1) {
    for (let x = 0; x < width; x++) out.push([...raw.subarray(at + 1 + x * 3, at + 4 + x * 3)]);
  }
  return out;
}

const bg = parseHex(resolveTheme("achart", "dark").bg);
const teal = parseHex(brandTeal.dark);

describe("drawingOf", () => {
  it("reads a brand file's size and path", () => {
    expect(drawingOf('<svg viewBox="0 0 37.5 16"><path fill="x" d="M1,2H3Z"/></svg>')).toEqual({
      width: 37.5,
      height: 16,
      d: "M1,2H3Z",
    });
  });

  it("refuses other files", () => {
    for (const svg of [
      '<svg viewBox="0 0 16 16"></svg>',
      '<svg><path d="M0,0"/></svg>',
      '<svg viewBox="0 0 16"><path d="M0,0"/></svg>',
    ]) {
      expect(() => drawingOf(svg)).toThrow("not a one-path brand file");
    }
  });
});

describe("tabIcon", () => {
  it("colours the mark for light and dark tab bars", () => {
    expect(tabIcon('<svg a="1"><path/></svg>')).toBe(
      `<svg a="1"><style>path{fill:${brandTeal.light}}@media (prefers-color-scheme:dark){path{fill:${brandTeal.dark}}}</style><path/></svg>`,
    );
  });
});

describe("images", () => {
  it("put the wordmark in the middle of the link preview", () => {
    const png = ogImage(wordmark);
    const view = new DataView(png.buffer, png.byteOffset);
    expect([view.getUint32(16), view.getUint32(20)]).toEqual([1200, 630]);
    const image = pixels(png, 1200);
    expect(image).toHaveLength(1200 * 630);
    const at = (x: number, y: number) => image[y * 1200 + x];
    expect(at(0, 0)).toEqual(bg);
    expect(at(1199, 629)).toEqual(bg);
    // The wordmark is 120 px tall from y 255 and 445 wide from x 377: its A's left stem runs
    // down to the baseline at y 375.
    expect(at(380, 377)).toEqual(bg);
    expect(at(380, 350)).toEqual(teal);
    expect(at(380, 270)).toEqual(bg);
    expect(at(375, 350)).toEqual(bg);
    // The t's foot ends at the wordmark's right edge.
    expect(at(821, 373)).toEqual(teal);
    expect(at(824, 373)).toEqual(bg);
  });

  it("put the mark on the touch icon with room around it", () => {
    const png = touchIcon(mark);
    const image = pixels(png, 180);
    expect(image).toHaveLength(180 * 180);
    const at = (x: number, y: number) => image[y * 180 + x];
    // The mark's left stem runs from x 37.5 to 48.75 below y 67.5.
    expect(at(43, 100)).toEqual(teal);
    expect(at(36, 100)).toEqual(bg);
    expect(at(43, 152)).toEqual(bg);
    expect(at(0, 0)).toEqual(bg);
  });
});

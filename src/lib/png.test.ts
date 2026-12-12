import { crc32, inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { at } from "./chart/data.ts";
import { encodePng } from "./png.ts";

interface Chunk {
  type: string;
  data: Uint8Array;
}

/** Splits a PNG into its chunks, checking each one's length and CRC. */
function chunks(png: Uint8Array): Chunk[] {
  const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
  const out: Chunk[] = [];
  for (let pos = 8; pos < png.length;) {
    const length = view.getUint32(pos);
    const body = png.subarray(pos + 4, pos + 8 + length);
    expect(view.getUint32(pos + 8 + length)).toBe(crc32(body));
    out.push({ type: new TextDecoder().decode(body.subarray(0, 4)), data: body.subarray(4) });
    pos += 12 + length;
  }
  return out;
}

describe("encodePng", () => {
  const rgb = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]);
  const png = encodePng({ width: 3, height: 2, rgb });

  it("starts with the signature", () => {
    expect([...png.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  });

  it("writes the header, the data and the end", () => {
    const all = chunks(png);
    expect(all.map((c) => c.type)).toEqual(["IHDR", "IDAT", "IEND"]);
    expect([...at(all, 0).data]).toEqual([0, 0, 0, 3, 0, 0, 0, 2, 8, 2, 0, 0, 0]);
    expect([...inflateSync(at(all, 1).data)]).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 10, 11, 12, 13, 14, 15, 16, 17, 18,
    ]);
    expect(at(all, 2).data).toHaveLength(0);
  });

  it("writes sizes past one byte", () => {
    const wide = encodePng({ width: 300, height: 257, rgb: new Uint8Array(300 * 257 * 3) });
    expect([...at(chunks(wide), 0).data.subarray(0, 8)]).toEqual([0, 0, 1, 44, 0, 0, 1, 1]);
  });
});

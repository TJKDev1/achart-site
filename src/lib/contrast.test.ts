import { describe, expect, it } from "vitest";
import { contrast, legible, luminance, mix, over, parseHex } from "./contrast.ts";

describe("parseHex", () => {
  it("reads short, long and alpha forms", () => {
    expect(parseHex("#0B7285")).toEqual([11, 114, 133]);
    expect(parseHex("#fff")).toEqual([255, 255, 255]);
    expect(parseHex("#E9EEEF1A")).toEqual([233, 238, 239]);
  });

  it("rejects anything else", () => {
    expect(() => parseHex("0B7285")).toThrow(RangeError);
    expect(() => parseHex("#12345")).toThrow(RangeError);
    expect(() => parseHex("teal")).toThrow("not a hex colour: teal");
    expect(() => parseHex("x#fff")).toThrow(RangeError);
    expect(() => parseHex("#ggg")).toThrow(RangeError);
  });
});

describe("contrast", () => {
  it("spans 1 to 21", () => {
    expect(luminance("#000000")).toBe(0);
    expect(luminance("#ffffff")).toBe(1);
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrast("#777777", "#777777")).toBe(1);
  });

  it("is symmetric", () => {
    expect(contrast("#0B7285", "#FAFAFA")).toBe(contrast("#FAFAFA", "#0B7285"));
  });

  // The brand teal figures in DESIGN-SYSTEM §6.
  it("matches the design system's published ratios", () => {
    expect(contrast("#0B7285", "#FAFAFA")).toBeCloseTo(5.35, 2);
    expect(contrast("#0B7285", "#FFFFFF")).toBeCloseTo(5.59, 2);
    expect(contrast("#2EB5CC", "#121212")).toBeCloseTo(7.67, 2);
  });

  it("uses the low-channel branch of the sRGB curve", () => {
    expect(luminance("#0a0a0a")).toBeCloseTo(0.003_035, 6);
  });
});

describe("mix", () => {
  it("runs from the first colour to the second", () => {
    expect(mix("#000000", "#FFFFFF", 0)).toBe("#000000");
    expect(mix("#000000", "#FFFFFF", 1)).toBe("#FFFFFF");
    expect(mix("#000000", "#FFFFFF", 0.5)).toBe("#808080");
    expect(mix("#FFFFFF", "#000000", 0.25)).toBe("#BFBFBF");
  });

  it("mixes each channel, rounds and pads it", () => {
    expect(mix("#102030", "#305070", 0.5)).toBe("#203850");
    expect(mix("#000000", "#0A1400", 0.5)).toBe("#050A00");
    expect(mix("#000000", "#030303", 0.5)).toBe("#020202");
    expect(mix("#abcdef", "#abcdef", 0.3)).toBe("#ABCDEF");
  });
});

describe("over", () => {
  it("lays a translucent colour over the ground", () => {
    expect(over("#FFFFFF80", "#000000")).toBe("#808080");
    expect(over("#00000000", "#336699")).toBe("#336699");
    expect(over("#000000FF", "#336699")).toBe("#000000");
  });

  it("takes an opaque colour as it is", () => {
    expect(over("#123456", "#FFFFFF")).toBe("#123456");
  });
});

describe("legible", () => {
  it("keeps a colour that already reads", () => {
    expect(legible("#000000", "#FFFFFF", ["#FFFFFF"], 21)).toBe("#000000");
    expect(legible("#0B7285", "#000000", ["#FAFAFA", "#FFFFFF"])).toBe("#0B7285");
  });

  it("moves toward the other colour until it reads on every ground", () => {
    // #A17909 reads 3.76 on #F3F9FA; a tenth of the way to black gets it to 4.5.
    const ink = legible("#A17909", "#121718", ["#F3F9FA", "#EBF2F4"]);
    expect(ink).not.toBe("#A17909");
    expect(contrast(ink, "#F3F9FA")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(ink, "#EBF2F4")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(mix("#A17909", "#121718", 0.1), "#EBF2F4")).toBeLessThan(4.5);
    expect(ink).toBe(mix("#A17909", "#121718", 0.2));
  });

  it("checks every ground, and needs the default 4.5", () => {
    expect(legible("#767676", "#000000", ["#000000", "#FFFFFF"])).toBe("#767676");
    expect(legible("#777777", "#000000", ["#FFFFFF"])).toBe(mix("#777777", "#000000", 0.1));
    expect(legible("#777777", "#000000", ["#000000", "#FFFFFF"], 3)).toBe("#777777");
    // Fine on black but not on white, and darker only gets worse on black.
    expect(legible("#777777", "#000000", ["#000000", "#FFFFFF"])).toBe("#000000");
  });

  it("ends at the other colour", () => {
    expect(legible("#808080", "#7F7F7F", ["#808080"])).toBe("#7F7F7F");
  });
});

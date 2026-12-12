import { describe, expect, it } from "vitest";
import { contrast, luminance, parseHex } from "./contrast.ts";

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

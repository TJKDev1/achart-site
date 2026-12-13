// WCAG 2 contrast, for the tests that hold every theme to AA (DESIGN-SYSTEM §4): 4.5 for text,
// 3 for lines and controls.

/** Parses `#rgb`, `#rrggbb` or `#rrggbbaa` (alpha is ignored) into 0–255 channels. */
export function parseHex(hex: string): [number, number, number] {
  const digits = /^#([\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/iu.exec(hex)?.[1];
  if (digits === undefined) throw new RangeError(`not a hex colour: ${hex}`);
  // Long forms keep their alpha digits; byte() reads only the first six.
  const full = digits.length === 3 ? digits.replaceAll(/./gu, "$&$&") : digits;
  const byte = (at: number) => Number.parseInt(full.slice(at, at + 2), 16);
  return [byte(0), byte(2), byte(4)];
}

function channel(value: number): number {
  const c = value / 255;
  // No 8-bit channel lands on 0.04045 exactly, so `<` would give the same results.
  // Stryker disable next-line EqualityOperator: equivalent at every 8-bit input
  return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Relative luminance, 0 for black to 1 for white. */
export function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** The contrast ratio between two colours, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const hex2 = (n: number) => Math.round(n).toString(16).padStart(2, "0").toUpperCase();

/** `a` mixed with `b` in sRGB: 0 gives `a`, 1 gives `b`. Alpha is ignored. */
export function mix(a: string, b: string, amount: number): string {
  const [ar, ag, ab] = parseHex(a);
  const [br, bg, bb] = parseHex(b);
  const at = (from: number, to: number) => hex2(from + (to - from) * amount);
  return `#${at(ar, br)}${at(ag, bg)}${at(ab, bb)}`;
}

/** A colour with alpha (`#rrggbbaa`) laid over an opaque `ground`, as the browser paints it. */
export function over(top: string, ground: string): string {
  const alpha = top.length === 9 ? Number.parseInt(top.slice(7), 16) / 255 : 1;
  return mix(ground, top, alpha);
}

/**
 * `ink` as it is if it reaches `min` against every ground, else moved toward `toward` a tenth at
 * a time until it does. For a theme colour the site sets text in, such as code highlighting.
 */
export function legible(ink: string, toward: string, grounds: readonly string[], min = 4.5): string {
  for (let step = 0; ; step++) {
    const colour = mix(ink, toward, step / 10);
    if (step === 10 || grounds.every((ground) => contrast(colour, ground) >= min)) return colour;
  }
}

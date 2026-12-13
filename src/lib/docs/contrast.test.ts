// The colour pairs the docs add (src/styles/docs.css) meet WCAG AA in every theme and mode:
// 4.5 for text, 3 for the callouts' bars. Code in the docs is written in text, text-muted and
// text-faint on surface, which src/lib/theme/theme.test.ts already holds to AA.
import { describe, expect, it } from "vitest";
import { contrast, parseHex } from "../contrast.ts";
import { resolveTheme } from "../theme/resolve.ts";
import { modes, themeIds } from "../theme/themes.ts";

const two = (n: number) => Math.round(n).toString(16).padStart(2, "0");

/** `over`, which may carry alpha (#rrggbbaa), laid on the opaque `under`. */
function composite(over: string, under: string): string {
  const alpha = over.length === 9 ? Number.parseInt(over.slice(7), 16) / 255 : 1;
  const top = parseHex(over);
  const bottom = parseHex(under);
  return `#${top.map((c, i) => two(c * alpha + (bottom[i] ?? 0) * (1 - alpha))).join("")}`;
}

function text(ink: string, ground: string) {
  expect(contrast(ink, ground)).toBeGreaterThanOrEqual(4.5);
}

describe("composite", () => {
  it("lays a translucent colour on a ground", () => {
    expect(composite("#FFFFFF80", "#000000")).toBe("#808080");
    expect(composite("#123456", "#FFFFFF")).toBe("#123456");
    expect(composite("#FFFFFF00", "#102030")).toBe("#102030");
  });
});

describe("docs colours", () => {
  for (const id of themeIds) {
    for (const mode of modes) {
      it(`meet AA in ${id} ${mode}`, () => {
        const t = resolveTheme(id, mode);
        // The current page and a hovered link in the nav.
        text(t.text, composite(t.selection, t.bg));
        text(t.text, composite(t.hover, t.bg));
        // Inline code.
        text(t.text, composite(t["surface-raised"], t.bg));
        // The callouts' bars.
        for (const ground of [t.bg, t.surface]) {
          expect(contrast(t.info.slice(0, 7), ground)).toBeGreaterThanOrEqual(3);
          expect(contrast(t.warning.slice(0, 7), ground)).toBeGreaterThanOrEqual(3);
        }
      });
    }
  }
});

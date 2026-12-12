import { describe, expect, it } from "vitest";
import { contrast, over } from "../contrast.ts";
import { codeColours } from "./css.ts";
import { resolveTheme } from "./resolve.ts";
import { modes, themeIds } from "./themes.ts";

// DESIGN-SYSTEM §4: WCAG AA in every theme and mode. Text roles the site writes in, on the
// page and on panels: 4.5. Lines and control edges: 3.
const hex = (colour: string) => colour.slice(0, 7);

describe("contrast", () => {
  for (const id of themeIds) {
    for (const mode of modes) {
      it(`meets AA in ${id} ${mode}`, () => {
        const t = resolveTheme(id, mode);
        for (const ground of [t.bg, t.surface]) {
          for (const ink of [
            t.text,
            t["text-muted"],
            t["text-faint"],
            t.up,
            t.down,
            t.teal,
            t["axis-text"],
          ]) {
            expect(contrast(hex(ink), hex(ground))).toBeGreaterThanOrEqual(4.5);
          }
          expect(contrast(hex(t["control-border"]), hex(ground))).toBeGreaterThanOrEqual(3);
        }
        expect(contrast(hex(t["on-accent"]), hex(t.accent))).toBeGreaterThanOrEqual(4.5);
      });

      it(`meets AA on raised panels, fills and focus in ${id} ${mode}`, () => {
        const t = resolveTheme(id, mode);
        // Dialogs and prompts sit on surface-raised.
        for (const ink of [t.text, t["text-muted"], t["text-faint"], t.up, t.down]) {
          expect(contrast(hex(ink), hex(t["surface-raised"]))).toBeGreaterThanOrEqual(4.5);
        }
        // Pressed and hovered controls are translucent fills over the page or a panel.
        for (const ground of [t.bg, t.surface]) {
          for (const fill of [t.selection, t.hover]) {
            for (const ink of [t.text, t["text-muted"]]) {
              expect(contrast(hex(ink), over(fill, hex(ground)))).toBeGreaterThanOrEqual(4.5);
            }
          }
        }
        expect(contrast(hex(t["on-accent"]), hex(t["accent-hover"]))).toBeGreaterThanOrEqual(4.5);
        for (const ground of [t.bg, t.surface, t["surface-raised"]]) {
          expect(contrast(hex(t.focus), hex(ground))).toBeGreaterThanOrEqual(3);
        }
        const code = codeColours(t);
        for (const ground of [t.bg, t.surface]) {
          for (const ink of [code["code-1"], code["code-2"]]) {
            expect(contrast(ink, hex(ground))).toBeGreaterThanOrEqual(4.5);
          }
        }
      });
    }
  }
});

describe("codeColours", () => {
  it("keeps series colours that read and darkens those that don't", () => {
    const dark = resolveTheme("achart", "dark");
    expect(codeColours(dark)).toEqual({ "code-1": dark["series-1"], "code-2": dark["series-2"] });
    const light = resolveTheme("achart", "light");
    expect(codeColours(light)["code-1"]).toBe(light["series-1"]);
    expect(codeColours(light)["code-2"]).not.toBe(light["series-2"]);
    expect(contrast(codeColours(light)["code-2"], light.surface)).toBeGreaterThanOrEqual(4.5);
  });

  it("checks the page as well as panels", () => {
    // Slate light's series-1 reads on its page but just misses on its panels.
    const slate = resolveTheme("slate", "light");
    expect(contrast(slate["series-1"], slate.bg)).toBeGreaterThanOrEqual(4.5);
    expect(codeColours(slate)["code-1"]).not.toBe(slate["series-1"]);
  });
});

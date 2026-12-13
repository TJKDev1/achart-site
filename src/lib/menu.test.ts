import { describe, expect, it } from "vitest";
import { menuMove } from "./menu.ts";

describe("menuMove", () => {
  it("steps and wraps with the arrow keys", () => {
    expect(menuMove("ArrowDown", 0, 4)).toBe(1);
    expect(menuMove("ArrowDown", 3, 4)).toBe(0);
    expect(menuMove("ArrowUp", 2, 4)).toBe(1);
    expect(menuMove("ArrowUp", 0, 4)).toBe(3);
  });

  it("jumps to the ends", () => {
    expect(menuMove("Home", 2, 4)).toBe(0);
    expect(menuMove("End", 1, 4)).toBe(3);
  });

  it("ignores other keys", () => {
    expect(menuMove("Enter", 1, 4)).toBeUndefined();
    expect(menuMove("a", 1, 4)).toBeUndefined();
  });
});

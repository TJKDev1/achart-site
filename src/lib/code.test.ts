import { describe, expect, it } from "vitest";
import { highlight } from "./code.ts";

describe("highlight", () => {
  it("splits marked-up code into runs", () => {
    expect(highlight("let <k>x</k> = <n>12</n>;<c>// hi</c> <s></s>.")).toEqual([
      ["let ", ""],
      ["x", "k"],
      [" = ", ""],
      ["12", "n"],
      [";", ""],
      ["// hi", "c"],
      [" ", ""],
      ["", "s"],
      [".", ""],
    ]);
  });

  it("adds no empty runs at the ends", () => {
    expect(highlight("<k>if</k> <k>else</k>")).toEqual([
      ["if", "k"],
      [" ", ""],
      ["else", "k"],
    ]);
    expect(highlight("plain")).toEqual([["plain", ""]]);
    expect(highlight("")).toEqual([]);
  });

  it("leaves other tags and unclosed ones as text", () => {
    expect(highlight("<x>a</x> <k>b</s>")).toEqual([["<x>a</x> <k>b</s>", ""]]);
  });
});

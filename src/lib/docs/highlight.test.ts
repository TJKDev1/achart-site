import { describe, expect, it } from "vitest";
import { tokenize } from "./highlight.ts";

describe("tokenize", () => {
  it("colours ChartScript", () => {
    expect(tokenize('let r = rsi(close, 14) // RSI\nplot(r, "RSI {x}")', "chartscript")).toEqual([
      ["let", "k"],
      [" r = rsi(close, ", ""],
      ["14", "n"],
      [") ", ""],
      ["// RSI", "c"],
      ["\nplot(r, ", ""],
      ['"RSI {x}"', "s"],
      [")", ""],
    ]);
  });

  it("reads ChartScript's unit literals and number forms as numbers", () => {
    for (const literal of [
      "25%",
      "4h",
      "1mo",
      "3R",
      "5m",
      "1d",
      "1w",
      "10_000",
      "0.5",
      "1.5e3",
      "2e-3",
      "1E+2",
    ]) {
      expect(tokenize(literal, "chartscript")).toEqual([[literal, "n"]]);
    }
    expect(tokenize("4hx", "chartscript")).toEqual([
      ["4", "n"],
      ["hx", ""],
    ]);
    expect(tokenize("1.x", "chartscript")).toEqual([
      ["1", "n"],
      [".x", ""],
    ]);
  });
});

describe("tokenize strings", () => {
  it("keeps escapes inside strings and stops a string at the line end", () => {
    expect(tokenize(String.raw`"a\"b" x`, "rust")).toEqual([
      [String.raw`"a\"b"`, "s"],
      [" x", ""],
    ]);
    expect(tokenize('"open\n"', "rust")).toEqual([['"open\n"', ""]]);
    expect(tokenize('"a\\\\" b', "rust")).toEqual([
      ['"a\\\\"', "s"],
      [" b", ""],
    ]);
  });
});

describe("tokenize Rust and TOML", () => {
  it("colours Rust", () => {
    expect(tokenize("pub fn x() -> u8 { 1 } // one", "rust")).toEqual([
      ["pub", "k"],
      [" ", ""],
      ["fn", "k"],
      [" x() -> u8 { ", ""],
      ["1", "n"],
      [" } ", ""],
      ["// one", "c"],
    ]);
    expect(tokenize("Self self_ ema2", "rust")).toEqual([
      ["Self", "k"],
      [" self_ ema2", ""],
    ]);
  });

  it("colours TOML, its table headers included", () => {
    expect(tokenize('[package]\nname = "x" # name\n  [lib]\nok = true\nn = 2', "toml")).toEqual([
      ["[package]", "k"],
      ["\nname = ", ""],
      ['"x"', "s"],
      [" ", ""],
      ["# name", "c"],
      ["\n  [lib]\nok = ", ""],
      ["true", "k"],
      ["\nn = ", ""],
      ["2", "n"],
    ]);
    expect(tokenize("a = 'lit'", "toml")).toEqual([
      ["a = ", ""],
      ["'lit'", "s"],
    ]);
    expect(tokenize("a = ['x']", "toml")).toEqual([
      ["a = [", ""],
      ["'x'", "s"],
      ["]", ""],
    ]);
  });
});

describe("tokenize TypeScript and the rest", () => {
  it("colours TypeScript, with all three quotes", () => {
    expect(tokenize("const a = 'x' + `y\n${1}` + \"z\"; // c", "ts")).toEqual([
      ["const", "k"],
      [" a = ", ""],
      ["'x'", "s"],
      [" + ", ""],
      ["`y\n${1}`", "s"],
      [" + ", ""],
      ['"z"', "s"],
      ["; ", ""],
      ["// c", "c"],
    ]);
    expect(tokenize(String.raw`'a\'b'`, "ts")).toEqual([[String.raw`'a\'b'`, "s"]]);
    expect(tokenize("`a\\`b`", "ts")).toEqual([["`a\\`b`", "s"]]);
  });

  it("leaves other languages plain", () => {
    expect(tokenize("let x = 1 // c", "sh")).toEqual([["let x = 1 // c", ""]]);
    expect(tokenize("let", "")).toEqual([["let", ""]]);
    expect(tokenize("let", "toString")).toEqual([["let", ""]]);
    expect(tokenize("", "rust")).toEqual([]);
  });

  it("keeps each language's keywords to itself", () => {
    expect(tokenize("when", "rust")).toEqual([["when", ""]]);
    expect(tokenize("when", "chartscript")).toEqual([["when", "k"]]);
    expect(tokenize("fn", "toml")).toEqual([["fn", ""]]);
    expect(tokenize("interface", "ts")).toEqual([["interface", "k"]]);
    expect(tokenize("# x", "rust")).toEqual([["# x", ""]]);
    expect(tokenize("undefined", "rust")).toEqual([["undefined", ""]]);
  });
});

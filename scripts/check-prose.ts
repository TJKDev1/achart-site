// Flags padding and sales words in page text, comments, docs and commit messages. The list
// follows the engine's docs/STYLE.md "Words to avoid", plus the sales words a website attracts.
//
// With no arguments it checks every tracked .md, .ts, .tsx and .css file. Given files, it checks
// only those (the pre-commit hook passes the staged ones). With `--commit-msg FILE` it checks a
// commit message. A line containing `prose:allow` is skipped. In Markdown, code blocks, inline
// code and URLs are ignored.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const words = [
  // From the engine's STYLE.md.
  "robust",
  "seamless",
  "seamlessly",
  "powerful",
  "cutting-edge",
  "state-of-the-art",
  "best-in-class",
  "world-class",
  "blazing fast",
  "blazingly fast",
  "game-changer",
  "elegant",
  "empower",
  "holistic",
  "synergy",
  "leverage",
  "leverages",
  "leveraging",
  "utilize",
  "utilizes",
  "utilizing",
  "facilitate",
  "facilitates",
  "streamline",
  "delve",
  "delves",
  "it's important to note",
  "it is important to note",
  "it's worth noting",
  "it is worth noting",
  "needless to say",
  "in order to",
  "basically",
  "essentially",
  "simply",
  "a wide range of",
  "plethora",
  "myriad",
  "tapestry",
  "furthermore",
  "moreover",
  "in conclusion",
  "in summary",
  // Sales words.
  "unleash",
  "supercharge",
  "supercharged",
  "next-generation",
  "next-gen",
  "revolutionary",
  "revolutionize",
  "effortless",
  "effortlessly",
  "ultimate",
  "harness",
  "unlock",
  "unparalleled",
  "game-changing",
  "lightning-fast",
  "take your trading to the next level",
];

// Whole words, case-insensitive; a space matches any run of whitespace, and an apostrophe
// matches either kind.
const pattern = new RegExp(
  String.raw`(?<![\w-])(?:${words
    .map((w) =>
      w
        .replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`)
        .replaceAll(" ", String.raw`\s+`)
        .replaceAll("'", "['’]"),
    )
    .join("|")})(?![\w-])`,
  "iu",
);

// This script lists the words on purpose.
const skip = new Set(["scripts/check-prose.ts"]);

function stripMarkdownCode(text: string): string[] {
  let fenced = false;
  return text.split("\n").map((line) => {
    if (/^\s*```/u.test(line)) {
      fenced = !fenced;
      return "";
    }
    if (fenced) return "";
    return line.replaceAll(/`[^`]*`/gu, "").replaceAll(/https?:\/\/[^\s)>]*/gu, "");
  });
}

function linesOf(file: string, text: string): string[] {
  return file.endsWith(".md") ? stripMarkdownCode(text) : text.split("\n");
}

function hitsIn(label: string, lines: readonly string[]): string[] {
  return lines.flatMap((line, index) =>
    !line.includes("prose:allow") && pattern.test(line) ? [`${label}:${index + 1}: ${line.trim()}`] : [],
  );
}

function tracked(): string[] {
  const out = execFileSync("git", ["ls-files", "*.md", "*.ts", "*.tsx", "*.css"], { encoding: "utf8" });
  return out.split("\n").filter((file) => file !== "");
}

function scan(args: readonly string[]): string[] {
  if (args[0] === "--commit-msg") {
    const file = args[1];
    if (file === undefined) throw new Error("usage: check-prose.ts --commit-msg FILE");
    // Lines starting with '#' are git's template, and `git commit -v` puts the diff after the
    // scissors line, so neither is part of the message.
    const text = readFileSync(file, "utf8").split(/^# -* >8 -*$/mu)[0] ?? "";
    return hitsIn(
      file,
      text.split("\n").map((line) => (line.startsWith("#") ? "" : line)),
    );
  }
  const files = args.length > 0 ? args : tracked();
  return files
    .filter((file) => !skip.has(file.replaceAll("\\", "/")))
    .flatMap((file) => hitsIn(file, linesOf(file, readFileSync(file, "utf8"))));
}

const hits = scan(process.argv.slice(2));
if (hits.length > 0) {
  console.error("prose: these lines use padding or sales words. Rewrite them, or add prose:allow");
  console.error("to the line if the word is correct:");
  for (const hit of hits) console.error(hit);
  process.exit(1);
}
console.log("prose: ok");

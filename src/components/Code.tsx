import type { CodePart } from "../lib/code.ts";

/** Highlighted code: k keyword, s string, n number, c comment. */
export function CodeParts({ parts }: { parts: readonly CodePart[] }) {
  return (
    <>
      {parts.map(([text, kind], i) =>
        kind === "" ? (
          text
        ) : (
          // oxlint-disable-next-line react/no-array-index-key -- the parts are static and never reorder
          <span key={i} class={kind}>
            {text}
          </span>
        ),
      )}
    </>
  );
}

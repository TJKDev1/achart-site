// Heading ids and page slugs. Heading ids follow GitHub's and mdBook's rule, so a link written
// for the file on GitHub, such as `DESIGN.md#7-determinism-d8`, finds the same heading here.

/** Lower case, punctuation dropped, each space a hyphen: "7. Determinism (D8)" is `7-determinism-d8`. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}\s_-]/gu, "")
    .replaceAll(/\s/gu, "-");
}

/** Gives each heading on a page its own id: a repeated one gets `-1`, `-2` and so on, as on GitHub. */
export function slugger(): (text: string) => string {
  const used = new Set<string>();
  return (text) => {
    const base = slugify(text) || "section";
    let id = base;
    for (let n = 1; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  };
}

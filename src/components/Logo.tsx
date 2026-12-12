import wordmark from "../brand/wordmark.svg?raw";
import mark from "../brand/mark.svg?raw";

// The logo files fill with currentColor, so the wrapper's colour sets the logo's (brand teal by
// default). Never draw the wordmark and the mark side by side (DESIGN-SYSTEM §6).
export function Logo({ kind = "wordmark", label = "AChart" }: { kind?: "wordmark" | "mark"; label?: string }) {
  return (
    <span
      class={`logo logo-${kind}`}
      role="img"
      aria-label={label}
      dangerouslySetInnerHTML={{ __html: kind === "wordmark" ? wordmark : mark }}
    />
  );
}

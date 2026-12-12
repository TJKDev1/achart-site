// The docs home: a door to each section and a few links straight to the pages people want most.
import { engineBook } from "../lib/docs/links.ts";

const doors = [
  { href: "/docs/use/", title: "Use AChart", line: "Charts, trading, customizing." },
  { href: "/docs/build/", title: "Build for AChart", line: "ChartScript and plugins." },
] as const;

const quick = [
  ["Getting started", "/docs/use/getting-started/"],
  ["Trading safely", "/docs/use/trading/"],
  ["Customizing", "/docs/use/customizing/"],
  ["ChartScript language", "/docs/build/chartscript/language/"],
  ["Built-ins", "/docs/build/chartscript/builtins/"],
  ["Your first plugin", "/docs/build/plugins/first-plugin/"],
  ["Engine reference", engineBook],
] as const;

export function Docs() {
  return (
    <div class="wrap">
      <section class="pane docs-home">
        <div class="phead">
          <h1>Docs</h1>
        </div>
        <div class="doors">
          {doors.map((door) => (
            <a key={door.href} class="door" href={door.href}>
              <h2>{door.title}</h2>
              <p>{door.line}</p>
            </a>
          ))}
        </div>
        <nav class="quick" aria-labelledby="quick-links">
          <h2 id="quick-links">Quick links</h2>
          <ul>
            {quick.map(([label, href]) => (
              <li key={href}>
                <a class="link" href={href}>
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </section>
    </div>
  );
}

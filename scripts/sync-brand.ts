// Copies the logo and the theme files from achart-app, which owns them (DESIGN-SYSTEM §6).
// Run it after either changes there: `pnpm sync-brand`. The copies are committed, so a build
// never needs the app's checkout.
import { cpSync, readdirSync } from "node:fs";
import { join } from "node:path";

const app = process.argv[2] ?? "../achart-app";
const copies = [
  { from: join(app, "assets/brand"), to: "src/brand", ext: ".svg" },
  { from: join(app, "assets/themes"), to: "src/themes", ext: ".json" },
];

for (const { from, to, ext } of copies) {
  for (const name of readdirSync(from).filter((n) => n.endsWith(ext))) {
    cpSync(join(from, name), join(to, name));
    console.log(`${join(from, name)} -> ${join(to, name)}`);
  }
}

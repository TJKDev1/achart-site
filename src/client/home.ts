// The home page's charts and controls. Ported from ui-mocks/website/01-chart.html; each section's
// code lives next to its markup in src/pages/home.
import "../styles/home.css";
import { createHome } from "../pages/home/context.ts";
import { initCharting } from "../pages/home/charting.client.ts";
import { initCustomize } from "../pages/home/customize.client.ts";
import { initHero } from "../pages/home/hero.client.ts";
import { initPlugins } from "../pages/home/plugins.client.ts";
import { initScript } from "../pages/home/script.client.ts";
import { initTrading } from "../pages/home/trading.client.ts";
import { initWorkflow } from "../pages/home/workflow.client.ts";

const home = createHome();
initHero(home);
initCharting(home);
initTrading(home);
initScript(home);
initWorkflow(home);
initCustomize(home);
initPlugins(home);

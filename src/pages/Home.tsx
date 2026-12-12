// The home page, ported from ui-mocks/website/01-chart.html. Every section renders in full at
// build time; src/client/home.ts brings the charts and controls to life.
import { Charting } from "./home/Charting.tsx";
import { Customize } from "./home/Customize.tsx";
import { Hero } from "./home/Hero.tsx";
import { Open } from "./home/Open.tsx";
import { Plugins } from "./home/Plugins.tsx";
import { Script } from "./home/Script.tsx";
import { Trading } from "./home/Trading.tsx";
import { Workflow } from "./home/Workflow.tsx";

export function Home() {
  return (
    <>
      <Hero />
      <div class="wrap">
        <Charting />
        <Trading />
        <Script />
        <Workflow />
        <Customize />
        <Plugins />
        <Open />
      </div>
    </>
  );
}

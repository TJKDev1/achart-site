// The marketplace index: every sample listing as a card. Without a script it's a plain list (the
// layout hides the filters); src/client/marketplace.ts runs the filters and draws the previews.
import { browse, defaultFilter, kindCounts, shownLabel } from "../lib/marketplace/browse.ts";
import { catalogue } from "../lib/marketplace/catalogue.ts";
import { kinds } from "../lib/marketplace/types.ts";
import { kindName } from "../lib/marketplace/item.ts";
import { Card } from "./marketplace/Card.tsx";

function Filters() {
  // The counts are written now so the chips don't change width when the script runs.
  const counts = kindCounts(catalogue, defaultFilter);
  return (
    <div class="mbar" data-needs-js>
      <fieldset class="kinds">
        <legend class="sr">Kind</legend>
        <button type="button" class="chip" data-kind="all" aria-pressed="true">
          All <span data-count="all">{counts.all}</span>
        </button>
        {kinds.map((kind) => (
          <button key={kind} type="button" class="chip" data-kind={kind} aria-pressed="false">
            {kindName(kind, true)} <span data-count={kind}>{counts[kind]}</span>
          </button>
        ))}
      </fieldset>
      <fieldset class="seg">
        <legend class="sr">Runs</legend>
        {(["all", "data", "code"] as const).map((runs) => (
          <button key={runs} type="button" data-runs={runs} aria-pressed={runs === "all" ? "true" : "false"}>
            {runs === "all" ? "All" : runs === "data" ? "Data" : "Code"}
          </button>
        ))}
      </fieldset>
      <label class="search">
        <span class="sr">Search</span>
        <input type="search" placeholder="Search" data-search autocomplete="off" />
      </label>
      <fieldset class="seg">
        <legend class="sr">Order</legend>
        <button type="button" data-order="name" aria-pressed="true">
          A–Z
        </button>
        <button type="button" data-order="newest" aria-pressed="false">
          Newest
        </button>
      </fieldset>
    </div>
  );
}

export function Marketplace() {
  const shown = browse(catalogue, defaultFilter);
  return (
    <div class="wrap">
      <section class="pane page mkt" data-market>
        <div class="phead">
          <h1>Marketplace</h1>
          <p>Sample listings. Not open yet.</p>
          <span class="tag preview">Preview</span>
        </div>
        <Filters />
        {/* Written now, so the script's first count matches it and isn't read out on load. */}
        <output class="sr" data-shown>
          {shownLabel(shown.length)}
        </output>
        <ul class="mcards" data-cards>
          {shown.map((item) => (
            <Card key={item.id} item={item} />
          ))}
        </ul>
        <p class="mnone" data-empty hidden>
          Nothing matches.{" "}
          <button type="button" class="link" data-clear>
            Clear filters
          </button>
        </p>
        <p class="mfoot">
          <span>Data items never run code</span>
          <span>Code is signed</span>
          <span>Nobody pays for a place</span>
        </p>
      </section>
    </div>
  );
}

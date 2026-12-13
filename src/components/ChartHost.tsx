/**
 * Where createChart (src/browser/chart) draws: `name` is what the page's script looks it up by.
 * Give a chart a `label`, or hide it from assistive technology when another chart already says
 * the same thing (the coming-soon page's second word).
 */
export function ChartHost(props: { name: string; label: string } | { name: string; hidden: true }) {
  return "label" in props ? (
    <figure class="chost" data-chart={props.name} aria-label={props.label} />
  ) : (
    <figure class="chost" data-chart={props.name} aria-hidden="true" />
  );
}

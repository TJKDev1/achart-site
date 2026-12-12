/** Where createChart (src/browser/chart) draws: `name` is what the page's script looks it up by. */
export function ChartHost({ name, label }: { name: string; label: string }) {
  return <figure class="chost" data-chart={name} aria-label={label} />;
}

/** An on/off switch. Without a `name` it just flips (src/pages/home/workflow.client.ts); with one, a script owns it. */
export function Switch({ on, label, name = "" }: { on: boolean; label: string; name?: string }) {
  return (
    <button
      type="button"
      class="switch"
      role="switch"
      aria-checked={on ? "true" : "false"}
      aria-label={label}
      data-switch={name}
    />
  );
}

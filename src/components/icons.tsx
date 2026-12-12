// Line icons, 16 or 24 px grids, drawn in currentColor. Decorative: label the control instead.
type IconProps = { class?: string };

export function SunIcon({ class: className }: IconProps) {
  return (
    <svg
      class={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </svg>
  );
}

export function MoonIcon({ class: className }: IconProps) {
  return (
    <svg
      class={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </svg>
  );
}

export function CheckIcon({ class: className = "chk" }: IconProps) {
  return (
    <svg
      class={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

export function WindowsIcon({ class: className }: IconProps) {
  return (
    <svg class={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M1 2.8 6.6 2v5.4H1zM7.4 1.9 15 .8v6.6H7.4zM1 8.2h5.6v5.4L1 12.8zM7.4 8.2H15v6.6l-7.6-1z" />
    </svg>
  );
}

export function DownloadIcon({ class: className }: IconProps) {
  return (
    <svg
      class={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M8 2v8M4.5 6.5 8 10l3.5-3.5M2.5 13.5h11" />
    </svg>
  );
}

export function PlayIcon({ class: className }: IconProps) {
  return (
    <svg class={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M4 2.5v11l9-5.5z" />
    </svg>
  );
}

export function PauseIcon({ class: className }: IconProps) {
  return (
    <svg class={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" />
    </svg>
  );
}

export function SealIcon({ class: className }: IconProps) {
  return (
    <svg
      class={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.6"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M8 1.5 13.5 4v4c0 3-2.4 5.4-5.5 6.5C4.9 13.4 2.5 11 2.5 8V4z" />
      <path d="m5.5 8 1.8 1.8L10.5 6.5" />
    </svg>
  );
}

export function AppleIcon({ class: className }: IconProps) {
  return (
    <svg class={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M11.2 8.5c0-1.5 1.2-2.2 1.3-2.3-.7-1-1.8-1.2-2.2-1.2-.9-.1-1.8.6-2.3.6-.5 0-1.2-.5-2-.5-1 0-2 .6-2.5 1.5-1.1 1.9-.3 4.6.8 6.1.5.7 1.1 1.6 1.9 1.5.8 0 1-.5 2-.5s1.2.5 2 .5c.8 0 1.3-.8 1.8-1.5.6-.8.8-1.6.8-1.7 0 0-1.6-.6-1.6-2.5zM9.7 4c.4-.5.7-1.2.6-1.9-.6 0-1.3.4-1.8.9-.4.4-.7 1.1-.6 1.8.7.1 1.3-.3 1.8-.8z" />
    </svg>
  );
}

export function LinuxIcon({ class: className }: IconProps) {
  return (
    <svg class={className} viewBox="0 0 16 16" fill="currentColor" fill-rule="evenodd" aria-hidden="true">
      <path d="M8 1C6.3 1 5.5 2.4 5.5 4c0 1-.3 1.6-.9 2.5C3.8 7.7 3 9 3 10.6c0 .6.1 1.1.4 1.6-.6.3-1.4.6-1.4 1.3 0 .9 1.6.9 2.6 1.2.9.3 1.5.8 2.2.8.5 0 .9-.3 1.2-.6.3.3.7.6 1.2.6.7 0 1.3-.5 2.2-.8 1-.3 2.6-.3 2.6-1.2 0-.7-.8-1-1.4-1.3.3-.5.4-1 .4-1.6 0-1.6-.8-2.9-1.6-4.1-.6-.9-.9-1.5-.9-2.5C10.5 2.4 9.7 1 8 1zm0 6c1.4 0 2.3 1.6 2.3 3.6S9.4 13.5 8 13.5s-2.3-.9-2.3-2.9S6.6 7 8 7z" />
    </svg>
  );
}

export function ChevronUpIcon({ class: className }: IconProps) {
  return (
    <svg
      class={className}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="m4 10 4-4 4 4" />
    </svg>
  );
}

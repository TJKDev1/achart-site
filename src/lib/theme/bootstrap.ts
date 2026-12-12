// The inline script Layout.tsx puts in every page's <head>. It runs before first paint so the page
// never flashes the wrong theme or mode. In order: `#light`, `#dark` or a theme id in the URL
// (`#paper-light` works too), then the visitor's saved choice, then the system setting.
import { defaultTheme, modeStorageKey, themeIds, themeStorageKey } from "./ids.ts";

export function themeBootstrap(): string {
  return `(()=>{const d=document.documentElement,ids=${JSON.stringify(themeIds)};let t=null,m=null;
try{t=localStorage.getItem(${JSON.stringify(themeStorageKey)});m=localStorage.getItem(${JSON.stringify(modeStorageKey)})}catch{}
for(const p of location.hash.slice(1).split(/[-,]/)){if(p==="light"||p==="dark")m=p;else if(ids.includes(p))t=p}
if(m!=="light"&&m!=="dark")m=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";
d.dataset.theme=ids.includes(t)?t:${JSON.stringify(defaultTheme)};d.dataset.mode=m})()`;
}

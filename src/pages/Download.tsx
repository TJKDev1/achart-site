// The download page: a card per platform, the visitor's first (src/client/download.ts moves it),
// then what every install shares and how to check a file. Every fact comes from src/lib/release.ts.
// Before the release, the cards list the planned installers without buttons, and the heading's
// tag says once that nothing is out yet.
import { DownloadIcon } from "../components/icons.tsx";
import { archLabel, downloadUrl, formatSize, installersFor, platformOrder } from "../lib/download.ts";
import type { Os } from "../lib/os.ts";
import { release, type Installer } from "../lib/release.ts";

const source = "https://github.com/TJKDev1/achart-app#building-and-running";

function Get({ installer }: { installer: Installer }) {
  return (
    <a class="btn btn-get" href={downloadUrl(release, installer)} download>
      <DownloadIcon />
      Download
    </a>
  );
}

function Platform({ os }: { os: Os }) {
  return (
    <article class="box plat" data-os={os} aria-labelledby={`os-${os}`}>
      <h2 id={`os-${os}`}>
        {os}
        <span class="yours">Your system</span>
      </h2>
      <div class="rows">
        {installersFor(release, os).map((installer) => (
          <div key={installer.file} class="row">
            <span>
              {installer.format}
              <small class="num">
                {archLabel(installer)}
                {release.released && ` · ${formatSize(installer.bytes)}`}
              </small>
            </span>
            {release.released && <Get installer={installer} />}
          </div>
        ))}
      </div>
      <p class="req">{release.requirements[os]}</p>
    </article>
  );
}

const facts = [
  ["Signed updates", "Checked before they install"],
  ["OS keyring", "Holds your API keys"],
  ["No account", "Download and run"],
] as const;

function Checksums() {
  if (!release.released) return <p class="muted">Published with each release.</p>;
  return (
    <div class="rows sums">
      {release.installers.map(({ file, sha256 }) => (
        <div key={file} class="row">
          <span class="file">{file}</span>
          <code class="sha">{sha256}</code>
        </div>
      ))}
    </div>
  );
}

function More() {
  return (
    <div class="box">
      <h3>More</h3>
      <div class="rows">
        <a class="row" href={release.notes}>
          Release notes
          <span class="link">GitHub</span>
        </a>
        <a class="row" href={source}>
          Build from source
          <span class="link">GitHub</span>
        </a>
      </div>
    </div>
  );
}

export function Download() {
  return (
    <div class="wrap">
      <section class="pane page">
        <div class="phead">
          <h1>Download</h1>
          <p>
            {release.released
              ? "Free for Windows, macOS and Linux."
              : "Planned for Windows, macOS and Linux."}
          </p>
          <span class="tag num">
            {release.released ? `v${release.version} · ${release.date}` : "Not released yet"}
          </span>
        </div>
        <div class="plats" data-plats>
          {platformOrder("Windows").map((os) => (
            <Platform key={os} os={os} />
          ))}
        </div>
        <div class="dfacts">
          {facts.map(([value, label]) => (
            <div key={value} class="dfact">
              <b>{value}</b>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <div class="dmore">
          <div class="box" id="checksums">
            <h3>
              Checksums
              <span>SHA-256</span>
            </h3>
            <div class="dpad">
              <Checksums />
            </div>
          </div>
          <More />
        </div>
      </section>
    </div>
  );
}

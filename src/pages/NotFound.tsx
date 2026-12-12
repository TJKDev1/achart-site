// The page static hosts serve for an address with no page (dist/404.html). Its links are absolute,
// as it can be served at any depth.
export function NotFound() {
  return (
    <div class="wrap">
      <section class="pane page nf">
        <p class="nf-code num" aria-hidden="true">
          404
        </p>
        <h1>Page not found</h1>
        <nav class="nf-links" aria-label="Where to go">
          <a class="btn btn-primary" href="/">
            Home
          </a>
          <a class="btn btn-quiet" href="/download/">
            Download
          </a>
          <a class="btn btn-quiet" href="/docs/">
            Docs
          </a>
        </nav>
      </section>
    </div>
  );
}

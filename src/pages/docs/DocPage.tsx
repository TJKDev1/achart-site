// One docs page: the docs nav on the left, the page in a readable measure, "On this page" on the
// right, and links to the pages before and after it. Narrow screens fold the nav and the page's
// headings into disclosures, so reading needs no JavaScript.
import { engineBook, githubUrl } from "../../lib/docs/links.ts";
import { neighbours, type NavLink, type NavSection } from "../../lib/docs/nav.ts";
import type { Doc } from "./content.ts";

const current = (path: string, here: string) => (path === here ? "page" : undefined);

function NavList({ links, here }: { links: readonly NavLink[]; here: string }) {
  return (
    <ul>
      {links.map((link) => (
        <li key={link.path}>
          <a href={link.path} aria-current={current(link.path, here)}>
            {link.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

function DocsNav({ nav, here }: { nav: readonly NavSection[]; here: string }) {
  return (
    <details class="dside">
      <summary>Contents</summary>
      <nav aria-label="Docs">
        {nav.map((section) => (
          <div class="dsec" key={section.path}>
            <a class="dsec-head" href={section.path} aria-current={current(section.path, here)}>
              {section.label}
            </a>
            <NavList links={section.links} here={here} />
            {section.groups.map((group) => (
              <div class="dgroup" key={group.label}>
                <p>{group.label}</p>
                <NavList links={group.links} here={here} />
              </div>
            ))}
          </div>
        ))}
        <div class="dsec">
          <a class="dsec-head" href={engineBook}>
            Engine reference <span aria-hidden="true">↗</span>
          </a>
        </div>
      </nav>
    </details>
  );
}

function Pager({ order, here }: { order: readonly NavLink[]; here: string }) {
  const { previous, next } = neighbours(order, here);
  return (
    <nav class="pager" aria-label="Previous and next page">
      {previous === undefined ? (
        <span />
      ) : (
        <a href={previous.path} rel="prev">
          <small>Previous</small>
          {previous.label}
        </a>
      )}
      {next === undefined ? null : (
        <a href={next.path} rel="next" class="pager-next">
          <small>Next</small>
          {next.label}
        </a>
      )}
    </nav>
  );
}

export function DocPage({
  doc,
  nav,
  order,
}: {
  doc: Doc;
  nav: readonly NavSection[];
  order: readonly NavLink[];
}) {
  const { title, html, headings } = doc.rendered;
  const section = nav.find((s) => doc.path.startsWith(s.path));
  return (
    <div class="docs">
      <DocsNav nav={nav} here={doc.path} />
      <header class="dhead">
        {section === undefined ? null : <p class="dcrumb">{section.label}</p>}
        <h1>{title}</h1>
      </header>
      {headings.length === 0 ? null : (
        <details class="dtoc">
          <summary>On this page</summary>
          <ul>
            {headings.map((heading) => (
              <li key={heading.id} class={`d${heading.depth}`}>
                <a href={`#${heading.id}`}>{heading.text}</a>
              </li>
            ))}
          </ul>
        </details>
      )}
      <div class="dbody">
        <div class="prose" dangerouslySetInnerHTML={{ __html: html }} />
        <Pager order={order} here={doc.path} />
        <p class="dsource">
          <a href={githubUrl(doc.source)}>
            {doc.synced ? `Synced from ${doc.source.repo}/${doc.source.path}` : "Source on GitHub"}
          </a>
        </p>
      </div>
    </div>
  );
}

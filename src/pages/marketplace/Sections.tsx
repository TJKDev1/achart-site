// The item page's sections below the preview: the data flow and permissions of code items,
// what a data item holds, and every item's versions.
import { CodeParts } from "../../components/Code.tsx";
import { SealIcon } from "../../components/icons.tsx";
import { highlight } from "../../lib/code.ts";
import { historyOf, isCode, latest, permissionRows } from "../../lib/marketplace/item.ts";
import { flowOf, permissionLabel, plainWords, type FlowNode } from "../../lib/marketplace/permissions.ts";
import type { CodeItem, Item } from "../../lib/marketplace/types.ts";

function Node({ node }: { node: FlowNode }) {
  return (
    <li
      class={node.risky ? "fnode risky" : "fnode"}
      title={node.risky ? "Needs the verified tier" : undefined}
    >
      {node.risky ? <SealIcon /> : null}
      {node.label}
      {node.risky ? <span class="sr"> (needs the verified tier)</span> : null}
    </li>
  );
}

export function Flow({ item }: { item: CodeItem }) {
  const flow = flowOf(item.role, latest(item.releases).permissions);
  return (
    <section class="isec">
      <h2>Data flow</h2>
      <div class="flow-d">
        <ul class="fcol">
          {flow.inputs.map((node) => (
            <Node key={node.label} node={node} />
          ))}
        </ul>
        <span class="wire" aria-hidden="true" />
        <div class="fself">
          <b>{item.kind === "plugin" ? item.plugin : item.name}</b>
          <span>{item.role}</span>
        </div>
        <span class="wire" aria-hidden="true" />
        <ul class="fcol">
          {flow.outputs.map((node) => (
            <Node key={node.label} node={node} />
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Permissions({ item }: { item: CodeItem }) {
  const rows = permissionRows(item);
  return (
    <section class="isec">
      <h2>
        Permissions <span class="count num">{rows.length}</span>
      </h2>
      <ul class="table">
        {rows.length === 0 ? <li class="trow-none">None</li> : null}
        {rows.map(({ permission, since }) => (
          <li key={permissionLabel(permission)}>
            <span>{plainWords(permission)}</span>
            <code>{permissionLabel(permission)}</code>
            <span class="since num">Since {since}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Versions({ item }: { item: Item }) {
  const rows = isCode(item)
    ? historyOf(item)
    : item.releases.map((r) => ({ ...r, added: [], removed: [] })).toReversed();
  return (
    <section class="isec">
      <h2>Versions</h2>
      <table class="versions">
        <thead>
          <tr>
            <th scope="col">Version</th>
            <th scope="col">Date</th>
            {isCode(item) ? <th scope="col">Permissions</th> : null}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.version} class={row.added.length > 0 ? "adds" : undefined}>
              <td class="num">
                {row.version}
                {i === 0 ? <span class="latest">Latest</span> : null}
              </td>
              <td class="num">{row.date}</td>
              {isCode(item) ? (
                <td>
                  {row.added.length + row.removed.length === 0 ? <span class="muted">—</span> : null}
                  {row.added.map((p) => (
                    <span key={permissionLabel(p)} class="pdiff add">
                      + {permissionLabel(p)}
                    </span>
                  ))}
                  {row.removed.map((p) => (
                    <span key={permissionLabel(p)} class="pdiff rem">
                      − {permissionLabel(p)}
                    </span>
                  ))}
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** What the item holds: a preset's settings, a study set's studies or a script's code. */
export function Contents({ item }: { item: Item }) {
  if (item.kind === "preset") {
    return (
      <section class="isec">
        <h2>Settings</h2>
        <ul class="table">
          <li>
            <span>Study</span>
            <code>{item.study}</code>
          </li>
          {item.settings.map(([name, value]) => (
            <li key={name}>
              <span>{name}</span>
              <code>{value}</code>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  if (item.kind === "study-set") {
    return (
      <section class="isec">
        <h2>Studies</h2>
        <ul class="table">
          {item.studies.map((study) => (
            <li key={study}>
              <span>{study}</span>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  if (item.kind === "script") {
    return (
      <section class="isec">
        <h2>Code</h2>
        <pre class="code box">
          <CodeParts parts={highlight(item.code)} />
        </pre>
      </section>
    );
  }
  return null;
}

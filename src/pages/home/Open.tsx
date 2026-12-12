const facts = [
  ["$0", "Every feature"],
  ["GPL-3.0", "Read every line"],
  ["No account", "Download and run"],
  ["Local", "Your data stays here"],
  ["No ads", "None, ever"],
] as const;

const repos = [
  ["achartengine", "Rust engine", "MIT or Apache-2.0"],
  ["achart-app", "Desktop app", "GPL-3.0"],
  ["chartscript", "Language", "MIT or Apache-2.0"],
] as const;

export function Open() {
  return (
    <section class="pane" id="open">
      <div class="phead">
        <h2>Free and open</h2>
      </div>
      <div class="facts">
        {facts.map(([value, label]) => (
          <div key={value} class="fact">
            <b>{value}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>
      <div class="repos">
        {repos.map(([name, what, licence]) => (
          <div key={name} class="repo">
            <span class="nm">
              {name}
              <small>{what}</small>
            </span>
            <span class="lic">
              {licence}
              <a class="link" href={`https://github.com/TJKDev1/${name}`}>
                Source<span class="sr"> of {name}</span>
              </a>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

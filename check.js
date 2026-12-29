// Workflow check, kept free of the DOM so that it can be tested in Node.

/** Finds `uses:` values line by line. Comments are ignored; block scalars (`run: |`) are skipped. */
export function findUses(text) {
  const out = [];
  let scalar = -1;
  text.split(/\r\n|\r|\n/).forEach((line, i) => {
    if (!line.trim()) return;
    const indent = line.match(/^ */)[0].length;
    if (scalar >= 0) {
      if (indent > scalar) return;
      scalar = -1;
    }
    if (/^\s*#/.test(line)) return;
    const block = line.match(/^(\s*(?:- +)?)[^#'"]*?:\s+[|>][+-]?\d?[+-]?\s*(?:#.*)?$/);
    if (block) { scalar = block[1].length; return; }
    const m = line.match(/^\s*(?:-\s+)?(?:"uses"|'uses'|uses)\s*:\s+(?:"([^"]*)"|'([^']*)'|([^\s#]+))/)
      || line.match(/[{,]\s*uses\s*:\s*(?:"([^"]*)"|'([^']*)'|([^\s,}#]+))/);
    if (m) out.push({ line: i + 1, value: (m[1] ?? m[2] ?? m[3]).trim() });
  });
  return out;
}

/** Compares references with the bundled data. Unknown is never reported as safe. */
export function checkWorkflow(text, data) {
  const results = [];
  for (const { line, value } of findUses(text)) {
    const at = value.indexOf("@");
    if (at < 0) continue;
    const path = value.slice(0, at).toLowerCase().split("/").slice(0, 2).join("/");
    const ref = value.slice(at + 1);
    if (!Object.hasOwn(data.actions, path)) continue;
    const action = data.actions[path];
    const base = { line, action: action.name, ref, latest: action.latest_release };
    if (!action.advisories.length) { results.push({ ...base, status: "none-known", advisories: [] }); continue; }
    if (action.moving.includes(ref)) { results.push({ ...base, status: "moving", advisories: [] }); continue; }
    const key = /^[0-9a-f]{40}$/i.test(ref) ? ref.toLowerCase() : ref;
    const codes = Object.hasOwn(action.refs, key) ? action.refs[key] : null;
    if (!codes) { results.push({ ...base, status: "unknown", advisories: [] }); continue; }
    const hits = action.advisories
      .map((a, i) => ({ ...a, state: codes[i], why: action.disputed?.[key]?.[a.id] ?? a.note }))
      .filter((a) => a.state !== "N");
    const status = hits.some((a) => a.state === "A") ? "affected" : hits.length ? "disputed" : "ok";
    results.push({ ...base, status, advisories: hits });
  }
  return results;
}

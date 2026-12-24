#!/usr/bin/env bash
set -euo pipefail

MANIFESTS=(
  ".claude-plugin/plugin.json"
  ".claude-plugin/marketplace.json"
  ".codex-plugin/plugin.json"
  ".cursor-plugin/plugin.json"
  ".antigravity-plugin/plugin.json"
  "gemini-extension.json"
)

fail=0

for f in "${MANIFESTS[@]}"; do
  if [ ! -f "$f" ]; then
    echo "MISSING: $f"
    fail=1
    continue
  fi
  if node -e "
    const m = JSON.parse(require('fs').readFileSync('$f', 'utf8'));
    const required = ['name', 'version', 'description'];
    const target = Array.isArray(m.plugins) ? m.plugins[0] : m;
    for (const key of required) {
      if (!target[key]) { console.error('$f missing required field: ' + key); process.exit(1); }
    }
  "; then
    echo "OK: $f"
  else
    fail=1
  fi
done

for skill in skills/*/SKILL.md; do
  [ -f "$skill" ] || continue
  if node - "$skill" <<'NODE'
    const fs = require('fs');
    const path = require('path');
    const skill = process.argv[2];
    const content = fs.readFileSync(skill, 'utf8');
    const match = content.match(/^---\n([\s\S]*?)\n---/);
    if (!match) { console.error(skill + ': no frontmatter found'); process.exit(1); }
    const fm = match[1];
    // [ \t] and not \s, so an empty value never takes the next line as its own.
    const field = (key) => {
      const line = fm.match(new RegExp('^' + key + ':(.*)$', 'm'));
      if (!line || !line[1].trim()) { console.error(skill + ': empty or missing ' + key); process.exit(1); }
      if (!/^[ \t]/.test(line[1])) { console.error(skill + ': ' + key + ' needs a space after the colon'); process.exit(1); }
      return line[1].trim();
    };
    const rawName = field('name');
    field('description');

    // A quoted name is read up to its closing quote, so a # inside the quotes is kept; an
    // unquoted name ends before a # comment.
    const quoted = rawName.match(/^(["'])(.*?)\1/);
    const name = quoted ? quoted[2] : rawName.replace(/[ \t]+#.*$/, '').trim();
    const folder = path.basename(path.dirname(skill));
    if (name !== folder) {
      console.error(skill + ': name "' + name + '" does not match folder "' + folder + '"');
      process.exit(1);
    }
NODE
  then
    echo "OK: $skill"
  else
    fail=1
  fi
done

exit $fail

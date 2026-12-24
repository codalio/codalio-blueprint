#!/usr/bin/env bash
set -euo pipefail

MANIFESTS=(
  "plugin.json"
  ".claude-plugin/plugin.json"
  "plugins/codalio-blueprint/.claude-plugin/plugin.json"
  ".claude-plugin/marketplace.json"
  ".codex-plugin/plugin.json"
  ".cursor-plugin/plugin.json"
  ".antigravity-plugin/plugin.json"
  "gemini-extension.json"
)

# Skills published to chat apps, shared with package-web.sh. Claude.ai limits
# a skill description to 200 characters, so these must stay at or under that.
# shellcheck source=scripts/web-skills.sh
source "$(dirname "${BASH_SOURCE[0]}")/web-skills.sh"
MAX_WEB_DESCRIPTION=200

fail=0

for f in "${MANIFESTS[@]}"; do
  if [ ! -f "$f" ]; then
    echo "MISSING: $f"
    fail=1
    continue
  fi
  if node -e "
    const m = JSON.parse(require('fs').readFileSync('$f', 'utf8'));
    const isMarketplace = Array.isArray(m.plugins);
    // A marketplace entry takes its version from the plugin's plugin.json, so it needs a source instead.
    const required = isMarketplace ? ['name', 'source', 'description'] : ['name', 'version', 'description'];
    // In a marketplace, check this repo's own entry; other plugins listed there have their own fields.
    const target = isMarketplace ? m.plugins.find((p) => p.name === 'codalio-blueprint') : m;
    if (!target) { console.error('$f has no plugins entry named codalio-blueprint'); process.exit(1); }
    for (const key of required) {
      if (!target[key]) { console.error('$f missing required field: ' + key); process.exit(1); }
    }
  "; then
    echo "OK: $f"
  else
    fail=1
  fi
done

# ticket-plan and bug-ticket write the same plan file, so their shared
# references must stay identical.
for ref in plan-file.md ui-mockups.md; do
  a="skills/ticket-plan/references/$ref"
  b="skills/bug-ticket/references/$ref"
  if ! cmp -s "$a" "$b"; then
    echo "DRIFT: $a and $b differ or one is missing; keep the two copies the same"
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

for name in "${WEB_SKILLS[@]}"; do
  skill="skills/$name/SKILL.md"
  if [ ! -f "$skill" ]; then
    echo "MISSING: $skill (listed in WEB_SKILLS)"
    fail=1
    continue
  fi
  if node -e "
    const fs = require('fs');
    const fm = (fs.readFileSync('$skill', 'utf8').match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
    const lines = fm.split('\n');
    const i = lines.findIndex((l) => /^description:/.test(l));
    let desc = i < 0 ? '' : lines[i].replace(/^description:/, '').trim();
    // Only a one-line value is counted correctly: a block scalar (>, |) or a
    // value that wraps onto indented lines would hide its real length.
    if (/^[>|]/.test(desc) || (i >= 0 && /^\s+\S/.test(lines[i + 1] || ''))) {
      console.error('$skill: description must be a single line, not a block or multi-line value');
      process.exit(1);
    }
    if (/^(['\"]).*\1$/.test(desc)) desc = desc.slice(1, -1);
    const len = [...desc].length;
    if (len > $MAX_WEB_DESCRIPTION) {
      console.error('$skill: description is ' + len + ' characters; chat apps allow at most $MAX_WEB_DESCRIPTION');
      process.exit(1);
    }
  "; then
    echo "OK: $skill description fits chat apps"
  else
    fail=1
  fi
done

# Versions: every manifest must match .release-please-manifest.json, and
# release-please must be set up to bump each one on the next release.
if node -e "
  const fs = require('fs');
  const manifests = process.argv.slice(1);
  const expected = JSON.parse(fs.readFileSync('.release-please-manifest.json', 'utf8'))['.'];
  const config = JSON.parse(fs.readFileSync('release-please-config.json', 'utf8'));
  const bumped = new Set((config.packages['.']['extra-files'] || [])
    .filter((e) => e.type === 'json' && e.jsonpath === '\$.version')
    .map((e) => e.path));
  let bad = false;
  for (const f of manifests) {
    if (!fs.existsSync(f)) continue;
    const m = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (Array.isArray(m.plugins)) {
      // Claude Code docs: don't set version in both plugin.json and the marketplace entry.
      m.plugins.forEach((p, i) => {
        if (p.version !== undefined) {
          console.error(f + ': plugins[' + i + '] sets version \"' + p.version + '\". Remove it: the version comes from .claude-plugin/plugin.json.');
          bad = true;
        }
      });
      continue;
    }
    if (m.version !== expected) {
      console.error(f + ': version is \"' + m.version + '\" but .release-please-manifest.json says \"' + expected + '\"');
      bad = true;
    }
    if (!bumped.has(f)) {
      console.error(f + ': not in release-please-config.json extra-files with jsonpath \$.version, so releases will not bump it');
      bad = true;
    }
  }
  if (bad) process.exit(1);
  console.log('OK: all manifest versions are ' + expected);
" "${MANIFESTS[@]}"; then
  :
else
  fail=1
fi

# Mods (Claude Code plugins under mods/) ship from the same marketplace, so
# each must be listed there, keep the release version, and be bumped by
# release-please; otherwise an update never reaches people who installed it.
if node -e "
  const fs = require('fs');
  const path = require('path');
  const expected = JSON.parse(fs.readFileSync('.release-please-manifest.json', 'utf8'))['.'];
  const config = JSON.parse(fs.readFileSync('release-please-config.json', 'utf8'));
  const bumped = new Set((config.packages['.']['extra-files'] || [])
    .filter((e) => e.type === 'json' && e.jsonpath === '\$.version')
    .map((e) => e.path));
  const listed = JSON.parse(fs.readFileSync('.claude-plugin/marketplace.json', 'utf8')).plugins;
  const dirs = fs.existsSync('mods') ? fs.readdirSync('mods', { withFileTypes: true }).filter((d) => d.isDirectory()) : [];
  let bad = false;
  const err = (msg) => { console.error(msg); bad = true; };
  for (const d of dirs) {
    const f = path.posix.join('mods', d.name, '.claude-plugin', 'plugin.json');
    if (!fs.existsSync(f)) { err('mods/' + d.name + ': missing .claude-plugin/plugin.json'); continue; }
    const m = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (m.name !== d.name) err(f + ': name \"' + m.name + '\" must match its folder, \"' + d.name + '\"');
    if (m.version !== expected) err(f + ': version is \"' + m.version + '\" but .release-please-manifest.json says \"' + expected + '\"');
    if (!bumped.has(f)) err(f + ': not in release-please-config.json extra-files with jsonpath \$.version, so releases will not bump it');
    const entry = listed.find((p) => p.name === m.name);
    if (!entry) err('.claude-plugin/marketplace.json: no plugins entry for mod ' + m.name);
    else if (entry.source !== './mods/' + d.name) err('.claude-plugin/marketplace.json: ' + m.name + ' source must be ./mods/' + d.name);
    else if (entry.version !== undefined) err('.claude-plugin/marketplace.json: ' + m.name + ' sets version. Remove it: the version comes from ' + f);
  }
  if (bad) process.exit(1);
  console.log('OK: ' + dirs.length + ' mod(s) listed in the marketplace at version ' + expected);
"; then
  :
else
  fail=1
fi

# The Blueprint pane publishes the Blueprint for Founders app with the skill
# text baked in. It must be rebuilt whenever those skills or its template change.
if [ -f scripts/build-founders-app.mjs ]; then
  node scripts/build-founders-app.mjs --check || fail=1
fi

# plugins/ holds the folders submitted to listings that read one folder:
# codalio-blueprint (Claude's plugin directory) and blueprint-review
# (github/awesome-copilot). Both are built from skills/ and the root manifests.
# They must be rebuilt after any skill changes, and may hold only files the
# directory accepts.
node scripts/build-directory-plugin.mjs --check || fail=1

# blueprint-review's manifest has its own description and keywords, so it isn't
# in MANIFESTS, but releases must still bump its version with the others.
if node -e "
  const fs = require('fs');
  const f = 'plugins/blueprint-review/plugin.json';
  const config = JSON.parse(fs.readFileSync('release-please-config.json', 'utf8'));
  const bumped = (config.packages['.']['extra-files'] || [])
    .some((e) => e.type === 'json' && e.jsonpath === '\$.version' && e.path === f);
  if (!bumped) { console.error(f + ': not in release-please-config.json extra-files with jsonpath \$.version, so releases will not bump it'); process.exit(1); }
  console.log('OK: ' + f + ' is bumped by releases');
"; then
  :
else
  fail=1
fi

# Metadata: description, keywords and marketplace tags must be identical
# everywhere they appear, so they can't drift. .claude-plugin/plugin.json is
# the reference. gemini-extension.json has no keywords field.
if node -e "
  const fs = require('fs');
  const ref = JSON.parse(fs.readFileSync('.claude-plugin/plugin.json', 'utf8'));
  const refKw = JSON.stringify(ref.keywords);
  let bad = false;
  const check = (where, field, value, expected) => {
    if (JSON.stringify(value) !== JSON.stringify(expected)) {
      console.error(where + ': ' + field + ' differs from .claude-plugin/plugin.json');
      bad = true;
    }
  };
  for (const f of process.argv.slice(1)) {
    if (!fs.existsSync(f)) continue;
    const m = JSON.parse(fs.readFileSync(f, 'utf8'));
    // [label, object, needsKeywords]. In a marketplace, only this repo's own
    // entry must match: other plugins listed there keep their own metadata.
    const targets = Array.isArray(m.plugins)
      ? [[f, m, false], ...m.plugins
          .map((p, i) => [f + ' plugins[' + i + ']', p, true])
          .filter(([, p]) => p.name === ref.name)]
      : [[f, m, f !== 'gemini-extension.json']];
    for (const [where, t, needsKeywords] of targets) {
      check(where, 'description', t.description, ref.description);
      if (needsKeywords || t.keywords !== undefined) check(where, 'keywords', t.keywords, ref.keywords);
      if (t.tags !== undefined) check(where, 'tags', t.tags, ref.keywords);
    }
  }
  if (bad) process.exit(1);
  console.log('OK: description and keywords match across manifests');
" "${MANIFESTS[@]}"; then
  :
else
  fail=1
fi

# Root plugin.json follows the Agent Plugins spec 1.0.0
# (https://agent-plugins.org/specification): exact $schema, closed field set,
# no skills field (skills are found in skills/ automatically).
if node -e "
  const fs = require('fs');
  const m = JSON.parse(fs.readFileSync('plugin.json', 'utf8'));
  const SCHEMA = 'https://agent-plugins.org/schemas/1.0.0/plugin.schema.json';
  const allowed = ['\$schema', 'name', 'version', 'description', 'author', 'homepage', 'repository', 'license', 'keywords', 'extensions'];
  let bad = false;
  const err = (msg) => { console.error('plugin.json: ' + msg); bad = true; };
  if (m['\$schema'] !== SCHEMA) err('\$schema must be ' + SCHEMA);
  if (!/^(?!.*(?:--|\.\.))[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\$/.test(m.name || '') || m.name.length > 64) err('invalid name');
  for (const k of Object.keys(m)) if (!allowed.includes(k)) err('field \"' + k + '\" is not allowed by the Agent Plugins spec');
  if (m.author !== undefined) {
    for (const k of Object.keys(m.author)) if (!['name', 'email', 'url'].includes(k)) err('author.' + k + ' is not allowed');
  }
  if (bad) process.exit(1);
  console.log('OK: plugin.json follows Agent Plugins 1.0.0');
"; then
  :
else
  fail=1
fi

exit $fail

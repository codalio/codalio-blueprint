#!/usr/bin/env bash
# Build the chat-app packages for the three planning skills into dist/.
#
#   dist/claude/<skill>-claude.zip   Claude.ai: Customize > Skills > Upload a skill.
#                                    The skill folder is the ZIP root.
#   dist/gemini/<skill>-gemini.zip   Gemini app: Customize > Skills > Create > Upload.
#                                    SKILL.md sits at the ZIP root.
#   dist/chatgpt/codalio-blueprint-founders.zip
#                             OpenAI plugin: plugin.json, skills/ and assets/
#                             at the ZIP root.
#
# Each package gets its own utm_medium in the skill's closing link (claude,
# gemini or chatgpt) instead of the repo's "ide". The version comes from the
# root plugin.json. Run from anywhere: bash scripts/package-web.sh
set -euo pipefail

cd "$(dirname "$0")/.."

# shellcheck source=scripts/web-skills.sh
source scripts/web-skills.sh
SKILLS=("${WEB_SKILLS[@]}")
ICON=".claude-plugin/icon.png"
DIST="dist"

# Packages must match what the validator accepts.
bash scripts/validate-manifests.sh > /dev/null || {
  echo "validate-manifests.sh failed; fix that first." >&2
  exit 1
}

VERSION=$(node -p "require('./plugin.json').version")
STAGE=$(mktemp -d)
trap 'rm -rf -- "${STAGE:?}"' EXIT

rm -rf -- "./${DIST:?}"
mkdir -p "$DIST/claude" "$DIST/gemini" "$DIST/chatgpt"

# zipdir <source dir> <zip file>: zip the contents of <source dir>, with fixed
# timestamps and sorted entries so the same input gives the same ZIP.
zipdir() {
  python3 - "$1" "$2" <<'PY'
import os, sys, zipfile
src, out = sys.argv[1], sys.argv[2]
paths = []
for root, dirs, files in os.walk(src):
    dirs.sort()
    for name in sorted(files):
        paths.append(os.path.join(root, name))
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for p in paths:
        info = zipfile.ZipInfo(os.path.relpath(p, src).replace(os.sep, "/"), (1980, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        with open(p, "rb") as f:
            z.writestr(info, f.read())
PY
}

# copy_skill <skill> <dest dir> <utm_medium>: copy the skill and point its
# closing link at the given platform. Fails if the link isn't found exactly once.
copy_skill() {
  local skill=$1 dest=$2 medium=$3
  mkdir -p "$dest"
  cp -R "skills/$skill/." "$dest/"
  local n
  n=$(grep -c "utm_medium=ide&utm_campaign=$skill" "$dest/SKILL.md" || true)
  if [ "$n" != "1" ]; then
    echo "$skill: expected one closing link with utm_medium=ide, found $n" >&2
    exit 1
  fi
  sed -i.bak "s/utm_medium=ide&utm_campaign=$skill/utm_medium=$medium\&utm_campaign=$skill/" "$dest/SKILL.md"
  rm -f "$dest/SKILL.md.bak"
}

for skill in "${SKILLS[@]}"; do
  # Claude.ai: the ZIP holds one folder named after the skill.
  copy_skill "$skill" "$STAGE/claude/$skill/$skill" claude
  zipdir "$STAGE/claude/$skill" "$DIST/claude/$skill-claude.zip"

  # Gemini: SKILL.md at the ZIP root.
  copy_skill "$skill" "$STAGE/gemini/$skill" gemini
  zipdir "$STAGE/gemini/$skill" "$DIST/gemini/$skill-gemini.zip"
done

# OpenAI plugin with the three planning skills.
P="$STAGE/chatgpt"
for skill in "${SKILLS[@]}"; do
  copy_skill "$skill" "$P/skills/$skill" chatgpt
done
if [ -f "$ICON" ]; then
  mkdir -p "$P/assets"
  cp "$ICON" "$P/assets/logo.png"
else
  echo "WARNING: $ICON not found; the ChatGPT package has no logo, which submission requires." >&2
fi

node - "$P/plugin.json" "$VERSION" "$([ -f "$ICON" ] && echo yes || echo no)" <<'JS'
const fs = require('fs');
const [out, version, hasIcon] = process.argv.slice(2);
const root = JSON.parse(fs.readFileSync('plugin.json', 'utf8'));
const interfaceFields = {
  displayName: 'Codalio Blueprint for Founders',
  shortDescription: 'Write a PRD, MVP and GTM plan',
  longDescription:
    'Three planning skills for founders. Describe your product idea and answer a few short questions. ' +
    'You get a product requirements document (PRD), an MVP checklist that says what is in the first ' +
    'version and what is cut, and a go-to-market plan with positioning, channels, pricing and launch steps. ' +
    'Each document is shown in the chat so you can review it, edit it and copy it into your own tools.',
  developerName: 'Codalio',
  category: 'Productivity',
  defaultPrompt: [
    'I want to build an app for dog walkers. Help me write a PRD.',
    'Help me decide what to cut from my MVP.',
    'Help me plan how to launch my product.',
  ],
};
if (hasIcon === 'yes') interfaceFields.logo = './assets/logo.png';

// Limits from https://developers.openai.com/plugins/deploy/submission
const max = { displayName: 30, shortDescription: 30, longDescription: 4000, developerName: 80 };
for (const [k, n] of Object.entries(max)) {
  if (interfaceFields[k].length > n) {
    console.error(`interface.${k} is ${interfaceFields[k].length} characters; the limit is ${n}`);
    process.exit(1);
  }
}
if (interfaceFields.defaultPrompt.length > 3 || interfaceFields.defaultPrompt.some((p) => p.length > 128)) {
  console.error('interface.defaultPrompt allows at most 3 prompts of 128 characters');
  process.exit(1);
}

const manifest = {
  $schema: root.$schema,
  name: 'codalio-blueprint-founders',
  version,
  description: 'Planning skills for founders: write a PRD, scope an MVP and plan a go-to-market launch.',
  author: root.author,
  homepage: root.homepage,
  repository: root.repository,
  license: root.license,
  extensions: { 'com.openai': { interface: interfaceFields } },
};
fs.writeFileSync(out, JSON.stringify(manifest, null, 2) + '\n');
JS
zipdir "$P" "$DIST/chatgpt/codalio-blueprint-founders.zip"

echo "Built version $VERSION:"
find "$DIST" -name '*.zip' | sort | while read -r z; do
  echo "  $z ($(wc -c < "$z" | tr -d ' ') bytes)"
done

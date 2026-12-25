#!/usr/bin/env bash
# Assemble GitHub Pages artifact from public/ (source of truth).
# Gap-fill only the money/hub dual-path pages — do not walk the whole repo
# and do not touch field-services country leaves.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
rm -rf out
python3 scripts/export-public-pages.py public out
# Build the actual publication artifact once; QA never creates missing content.
node scripts/render-discovery-locales.cjs out/
node scripts/render-operational-tools.cjs out/
# Generate FinOps scenario pages and promotion blocks into out/
node scripts/render-finops-scenario.cjs out/
# public/sitemap-0.xml + sitemap.xml (index → sitemap-0) + robots.txt ship as-is.

# Validate every legacy fallback source before copy. The checkout must remain quiescent.
# A regular file under a symlink directory could otherwise alias excluded ops documents.
copy_public_file() {
  local source="$1"
  local destination="$2"
  local ancestor="$source"
  case "$source" in
    ""|/*|..|../*|*/../*|*/..)
      echo "ERROR: invalid fallback source path" >&2
      return 1
      ;;
  esac
  while :; do
    if [ -L "$ancestor" ]; then
      echo "ERROR: fallback source links are not permitted" >&2
      return 1
    fi
    case "$ancestor" in
      */*) ancestor="${ancestor%/*}" ;;
      *) break ;;
    esac
  done
  if [ ! -f "$source" ]; then
    echo "ERROR: fallback source must be a regular file" >&2
    return 1
  fi
  cp -a "$source" "$destination"
}

# Dual-path gap-fill (public wins). Hubs only — never copy country leaves.
for d in field-services field-services-brazil plans discovery enterprise about solutions blog managed-it-services ai-consulting-services finops-consulting autonomous-ai-agents healthcare-it-hipaa fintech-it-ai; do
  if [ -f "$d/index.html" ] && [ ! -f "out/$d/index.html" ]; then
    mkdir -p "out/$d"
    copy_public_file "$d/index.html" "out/$d/index.html"
  fi
done
if [ -f field-services/brazil/index.html ] && [ ! -f out/field-services/brazil/index.html ]; then
  mkdir -p out/field-services/brazil
  copy_public_file field-services/brazil/index.html out/field-services/brazil/index.html
fi

# Dual-path blog posts (public wins). Slug hubs only — never walk the whole repo.
if [ -d blog ]; then
  for f in blog/*/index.html; do
    [ -f "$f" ] || continue
    rel="${f#blog/}"
    if [ ! -f "out/blog/$rel" ]; then
      mkdir -p "out/blog/$(dirname "$rel")"
      copy_public_file "$f" "out/blog/$rel"
    fi
  done
fi

# Family A chrome assets
for f in assets/css/site.css assets/js/zion-shell.js css/site.css; do
  if [ -f "public/$f" ] && [ ! -f "out/$f" ]; then
    mkdir -p "out/$(dirname "$f")"
    copy_public_file "public/$f" "out/$f"
  elif [ -f "$f" ] && [ ! -f "out/$f" ]; then
    mkdir -p "out/$(dirname "$f")"
    copy_public_file "$f" "out/$f"
  fi
done

# Normalize every full HTML page in the deploy artifact to the shared Zion Family A chrome.
# Source pages and app logic remain untouched; only the assembled out/ artifact is adapted.
node scripts/apply-family-a-chrome.cjs out

touch out/.nojekyll

# DURABLE GUARD: reject stub / placeholder service paths before Pages publish.
# Prevents Pay RED when a thin meta-refresh stub overwrites live ai-automation
# (e.g. hero-carousel workflow_dispatch publishing stub out/).
# FIELD-SERVICES LOCK: this gate does not touch field-services country leaves.
assert_service_path() {
  local rel="$1"
  local kind="$2"
  local f="out/$rel"
  if [ ! -f "$f" ]; then
    # Reconcile once from source of truth (public/) or repo root before failing.
    # public/ is the source of truth for Pages; a transient copy gap must not
    # publish a Pay RED, but a genuinely absent page must still fail closed.
    if [ -f "public/$rel" ]; then
      mkdir -p "out/$(dirname "$rel")"
      copy_public_file "public/$rel" "$f"
      echo "RECOVERED out/$rel from public/$rel" >&2
    elif [ -f "$rel" ]; then
      mkdir -p "out/$(dirname "$rel")"
      copy_public_file "$rel" "$f"
      echo "RECOVERED out/$rel from $rel" >&2
    fi
  fi
  if [ ! -f "$f" ]; then
    echo "ERROR: missing money path out/$rel" >&2
    echo "ERROR: source public/$rel present=$([ -f "public/$rel" ] && echo yes || echo no)" >&2
    echo "ERROR: out/$(dirname "$rel") listing: $(ls "out/$(dirname "$rel")" 2>/dev/null | head -8 | tr '\n' ' ')" >&2
    exit 1
  fi
  local sz
  sz=$(wc -c < "$f" | tr -d ' ')
  if [ "$sz" -lt 5120 ]; then
    echo "ERROR: out/$rel is stub-sized (${sz}B < 5KB)" >&2
    exit 1
  fi
  case "$kind" in
    paid)
      if ! grep -Fq 'eVqcN6fck5dtfxZdW04ZR26' "$f"; then
        echo "ERROR: out/$rel lacks live Starter Pay link eVqcN6fck5dtfxZdW04ZR26" >&2
        exit 1
      fi
      ;;
    free)
      if grep -Fiq 'buy.stripe.com' "$f"; then
        echo "ERROR: free Discovery must link to plan information, not a paid checkout" >&2
        exit 1
      fi
      ;;
    *)
      echo "ERROR: unknown service path type: $kind" >&2
      exit 1
      ;;
  esac
  if grep -Fi 'http-equiv="refresh"' "$f" >/dev/null \
    || grep -Fi "http-equiv='refresh'" "$f" >/dev/null \
    || grep -Fq 'PLACEHOLDER' "$f"; then
    echo "ERROR: out/$rel looks like a meta-refresh / PLACEHOLDER stub redirect" >&2
    exit 1
  fi
  echo "OK $kind service path out/$rel (${sz}B)"
}

assert_service_path services/ai-automation/index.html paid
assert_service_path plans/index.html paid
assert_service_path discovery/index.html free

# Apply the owner-confirmed contact after every generator and recovery copy.
node --test scripts/normalize-zion-contact.test.cjs
node scripts/normalize-zion-contact.cjs out/

# Legacy service aliases must land on the catalog, never refresh themselves.
node --test scripts/check-legacy-redirects.test.cjs
node scripts/check-legacy-redirects.cjs out/

# Retired generated service URLs resolve to the current catalog and are not indexed.
node --test scripts/render-legacy-service-aliases.test.cjs
node scripts/render-legacy-service-aliases.cjs out/

# Complete all maintained families before checking the immutable final bytes.
node scripts/render-productivity-release.cjs out/
node scripts/render-field-evidence-release.cjs out/
node scripts/render-finops-scenario.cjs out/ --tool-promotions-only
python3 scripts/connect-app-catalog.py out/
node scripts/normalize-zion-contact.cjs out/
node scripts/test-discovery-current-form.cjs out/discovery/index.html
node scripts/test-discovery-locales.cjs out/
python3 scripts/assert-no-private-ops.py out
node scripts/verify-productivity-publication.cjs out

echo "Prepared out ($(find out -type f | wc -l) files)"

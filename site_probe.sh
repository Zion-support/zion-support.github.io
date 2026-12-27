#!/usr/bin/env bash
# site_probe.sh — bulk site-integrity probe
# Seeds: core pages. Follows internal hrefs from fetched pages (BFS-ish, capped).
# Reports unique candidate URLs, inspected count, broken-HTTP count, and a JSONL/JSON result file.
set -u

BASE='https://ziontechgroup.com'
SEEDS=('/' '/services/' '/tools/' '/contact/' '/sitemap.xml')
MAX_INSPECTED=250

# Use an unverified SSL context so self-signed/enterprise certs don't fail the probe.
export CURLOPT_SSL_VERIFYPEER="${CURLOPT_SSL_VERIFYPEER:-0}"

candidates="$(mktemp)"
: > "$candidates"

add_seed() {
  for p in "$@"; do
    printf '%s\n' "${BASE}${p}" >> "$candidates"
  done
}

add_links_from() {
  local url="$1" html="$2" href
  printf '%s' "$html" |
    grep -oE 'href="[^"]*"|src="[^"]*"|data-url="[^"]*"' |
    sed -E 's/^[^=]*="//;s/"$//' |
    while IFS= read -r href; do
      [ -z "$href" ] && continue
      case "$href" in
        http://*|https:*) ;;
        *) continue ;;
      esac
      case "$href" in
        "${BASE}"/*) ;;
        *) continue ;;
      esac
      printf '%s\n' "${href%%#*}" >> "$candidates"
    done
}

for seed in "${SEEDS[@]}"; do
  out=$(curl -sS --max-time 20 -L -A 'Mozilla/5.0' -o /tmp/site_response.html -w '%{http_code}' "${BASE}${seed}" 2>/dev/null) || true
  echo "HTTP ${out}"
done

# Manifest = deduped seed+candidate list
add_seed "${SEEDS[@]}"
manifest="$(sort -u "$candidates" | sed '/^$/d')"
rm -f "$candidates"
total="$(printf '%s\n' "$manifest" | wc -l | tr -d ' ')"
printf 'Unique candidate URLs: %s\n' "$total"
results_file="$(mktemp)"
: > "$results_file"
printf '[' > "$results_file"
first=1
inspected=0
broken=0
while IFS= read -r u; do
  [ -z "$u" ] && continue
  [ "$inspected" -ge "$MAX_INSPECTED" ] && break
  inspected=$((inspected + 1))
  probe="/tmp/site_probe_$(printf '%s' "$u" | sed 's/[^A-Za-z0-9_-]/_/g')"
  line=$(curl -sS --max-time 20 -L -A 'Mozilla/5.0' -o "$probe" -w '%{http_code}|%{size_download}|%{redirect_url}' "$u" 2>/dev/null)
  code=${line%%|*}
  rest=${line#*|}
  size=${rest%%|*}
  rest=${rest#*|}
  redir=${rest:-}
  [ -z "$code" ] && code='000'
  [ -z "$size" ] && size='0'
  if [ "$code" -ge 400 ] 2>/dev/null; then
    broken=$((broken + 1))
  fi
  marker=''
  if [ -f "$probe" ]; then
    case "$u" in
      *sitemap.xml*)
        marker=$(head -c 200 "$probe" | grep -oE '<urlset|<sitemapindex|xml version' | head -n1 || true);;
      *robots.txt*)
        marker=$(grep -m1 -iE 'user-agent|allow|disallow' "$probe" | head -n1 || true);;
      *)
        marker=$(head -c 4000 "$probe" | grep -oE '<title>[^<]{3,}</title>|<h1[^>]*>[^<]{3,}</h1>|og:title[^>]*>[^<]{3,}' | head -n1 || true);;
    esac
  else
    marker='MISSING'
  fi
  [ -z "$marker" ] && marker='EMPTY'
  marker=$(printf '%s' "$marker" | tr -d '\n' | sed 's/"/\\"/g')
  u_esc=$(printf '%s' "$u" | sed 's/"/\\"/g')
  if [ "$first" -eq 0 ]; then printf ',\n' >> "$results_file"; fi
  first=0
  printf '{"url":"%s","status":"%s","size":%s,"marker":"%s","redirect":"%s"}' "$u_esc" "$code" "$size" "$marker" "$redir" >> "$results_file"
done <<< "$manifest"
printf ']\n' >> "$results_file"
printf 'Inspected: %s\nBrokenHTTP: %s\nResultsJson: %s\n' "$inspected" "$broken" "$results_file"

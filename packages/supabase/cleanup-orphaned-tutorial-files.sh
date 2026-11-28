#!/usr/bin/env bash
# One-off clean-up (2026-11-28): removes the storage files (slide images + narration audio) of orphaned
# test tutorials whose rows were deleted with SQL. Details: docs/cleanup-orphaned-tutorials-2026-11-28.md
#
#   batch1 — Anger, Self management                               (done 2026-11-28)
#   batch2 — Tooth brush, hello, Backward counting, Focus
#
#   ./cleanup-orphaned-tutorial-files.sh batch2            # dry run: only lists
#   ./cleanup-orphaned-tutorial-files.sh batch2 --delete   # deletes
#
# Needs SUPABASE_SECRET_KEY in the environment (West sb_secret_… key), e.g.:
#   read -s SUPABASE_SECRET_KEY && export SUPABASE_SECRET_KEY     (paste, Enter — nothing is shown)
# Never put the key in this file or commit it. Run the SQL delete of the rows first.

set -euo pipefail

REF="zmwckczpxvzgwznxzfov"                      # West
BASE="https://$REF.supabase.co/storage/v1"

# "<tutorial id>:<number of slides>" — files are <id>/frame-1 … frame-N (.png images, .mp3 audio)
BATCH1=(
  "c383580d-b8f5-4b69-819e-f78c34770c43:3"   # Anger
  "95d71c07-307a-4772-a536-166aefb28c84:4"   # Self management
)
BATCH2=(
  "eba303c4-b2bd-47a7-bc68-caa5de695ec3:4"   # Daily Living: Tooth brush…
  "adce5169-8178-4afe-ab32-012e5b8e79d4:3"   # hello
  "ac7eb5e8-4730-420a-822c-08915c6a4ced:3"   # Backward counting
  "60d802cf-5c3d-4af4-9bf0-9f1eb6be306f:4"   # Focus
)

case "${1:-}" in
  batch1) TUTORIALS=("${BATCH1[@]}") ;;
  batch2) TUTORIALS=("${BATCH2[@]}") ;;
  *) echo "Usage: $0 batch1|batch2 [--delete]" >&2; exit 1 ;;
esac
MODE="dry-run"
[ "${2:-}" = "--delete" ] && MODE="delete"

if [ -z "${SUPABASE_SECRET_KEY:-}" ]; then
  echo "Set SUPABASE_SECRET_KEY first (the West sb_secret_… key). Nothing done." >&2
  exit 1
fi

IMAGES=(); AUDIO=()
for entry in "${TUTORIALS[@]}"; do
  id=${entry%%:*}; n=${entry##*:}
  for ((i = 1; i <= n; i++)); do
    IMAGES+=("$id/frame-$i.png")
    AUDIO+=("$id/frame-$i.mp3")
  done
done

# JSON array of paths: ["a","b",…]
json_paths() { printf '"%s",' "$@" | sed 's/,$//; s/^/[/; s/$/]/'; }

remove() {   # remove <bucket> <paths…>
  local bucket=$1; shift
  echo "── $bucket ($# files)"
  printf '   %s\n' "$@"
  if [ "$MODE" = "delete" ]; then
    local body status deleted
    body=$(curl -s -w $'\n%{http_code}' -X DELETE "$BASE/object/$bucket" \
      -H "apikey: $SUPABASE_SECRET_KEY" \
      -H "Content-Type: application/json" \
      -d "{\"prefixes\": $(json_paths "$@")}")
    status=${body##*$'\n'}
    body=${body%$'\n'*}
    deleted=$(printf '%s' "$body" | grep -o '"name"' | wc -l | tr -d ' ')
    echo "   → HTTP $status, $deleted removed"
    [ "$status" = "200" ] || echo "   response: $body"
  fi
}

echo "Project: $REF — ${1} — mode: $MODE"
remove tutorial-images "${IMAGES[@]}"
remove tutorial-audio  "${AUDIO[@]}"

[ "$MODE" = "dry-run" ] && echo "Dry run only. Re-run with: $0 $1 --delete"
exit 0

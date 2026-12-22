#!/usr/bin/env bash
# Marks of what a check has already covered, so the next check of that kind reads only the changes.
# A mark is a commit of the working copy, uncommitted and new files included. It is local (an ordinary push does not send it)
# and survives git gc. Run from the root of the checked repository.
#
#   coverage.sh status                                       every kind: last mark and how much changed since
#   coverage.sh <kind> current                               sha of the state being checked, take it before reading
#   coverage.sh <kind> delta [ref] | diff [ref] [-- paths]   what changed since the last mark
#   coverage.sh <kind> mark <full|delta|part-name> <sha> <found> <fixed>   the note comes from stdin
#   coverage.sh <kind> last | list | notes-dir
#
# Kinds: code tests security speed browser design seo. Marks live in refs/coverage/<kind>, notes in .git/coverage/<kind>.
set -euo pipefail

KINDS="code tests security speed browser design seo"
usage() { sed -n '6,10p' "$0" >&2; exit 1; }

skill_of() {
  case "$1" in
    code) echo branch-review ;; security) echo security-check ;; speed) echo performance-check ;;
    browser) echo browser-qa ;; design) echo impeccable ;; seo) echo nuxtjs-seo ;;
  esac
}

use_kind() {
  case " $KINDS " in *" $1 "*) ;; *) echo "unknown kind: $1. Kinds: $KINDS" >&2; exit 1 ;; esac
  kind="$1"
  refs="refs/coverage/$kind"
  notes_dir="$common_dir/coverage/$kind"
}

snapshot() {
  local tmp_index tree
  tmp_index="$(mktemp)"
  rm -f "$tmp_index"
  if [ -f "$git_dir/index" ]; then cp "$git_dir/index" "$tmp_index"; fi
  GIT_INDEX_FILE="$tmp_index" git add -A
  tree="$(GIT_INDEX_FILE="$tmp_index" git write-tree)"
  rm -f "$tmp_index"
  git commit-tree "$tree" -p HEAD -m "coverage snapshot"
}

# Latest complete mark of the current branch: the id ends with -full or -delta (a part never counts as everything checked),
# and its parent commit is an ancestor of HEAD (skips other branches and history before a rebase).
last_ref() {
  local ref
  for ref in $(git for-each-ref --sort=-creatordate --format='%(refname)' "$refs/"); do
    case "$ref" in *-full | *-delta) ;; *) continue ;; esac
    if git merge-base --is-ancestor "$ref^" HEAD 2>/dev/null; then
      echo "$ref"
      return
    fi
  done
}

base_or_stop() {
  base="${1:-$(last_ref)}"
  [ -n "$base" ] || { echo "no $kind mark for this branch: check everything" >&2; exit 1; }
}

[ $# -gt 0 ] || usage
git_dir="$(git rev-parse --absolute-git-dir)"
common_dir="$(cd "$(git rev-parse --git-common-dir)" && pwd)"
cd "$(git rev-parse --show-toplevel)"

if [ "$1" = status ]; then
  now="$(snapshot)"
  for each in $KINDS; do
    use_kind "$each"
    ref="$(last_ref)"
    if [ -z "$ref" ]; then echo "$kind: never checked in full"; continue; fi
    changed="$(git diff --name-only "$ref" "$now" | wc -l | tr -d ' ')"
    echo "$kind: ${ref##*/}, files changed since: $changed"
  done
  exit
fi

use_kind "$1"
cmd="${2:-}"
[ $# -lt 2 ] || shift 2

case "$cmd" in
  current) snapshot ;;
  last) last_ref ;;
  notes-dir) mkdir -p "$notes_dir"; echo "$notes_dir" ;;
  mark)
    [ $# -eq 4 ] || usage
    scope="$1" sha="$2" found="$3" fixed="$4"
    case "$found$fixed" in *[!0-9]*) echo "found and fixed are numbers" >&2; exit 1 ;; esac
    git rev-parse --quiet --verify "$sha^{commit}" >/dev/null || { echo "no such snapshot: $sha" >&2; exit 1; }
    if [ "$scope" = delta ]; then base_or_stop; fi
    note="$(cat)"
    [ -n "$note" ] || { echo "the note is empty: say what was checked, the result and what was not checked" >&2; exit 1; }
    id="$(date +%Y%m%d-%H%M)-$scope"
    if git show-ref --quiet "$refs/$id"; then id="$(date +%Y%m%d-%H%M%S)-$scope"; fi
    mkdir -p "$notes_dir"
    printf 'Snapshot: %s\nFound: %s, fixed: %s\n%s\n' "$sha" "$found" "$fixed" "$note" > "$notes_dir/$id.md"
    git update-ref "$refs/$id" "$sha"
    skill="$(skill_of "$kind")"
    if [ -n "$skill" ]; then
      node "$(dirname "$0")/skill-usage.mjs" checked "$skill" "$found" "$fixed" || echo "the mark is saved, the usage record is not" >&2
    fi
    echo "$refs/$id $sha"
    ;;
  list)
    git for-each-ref --sort=creatordate --format='%(refname) %(objectname:short) %(creatordate:iso)' "$refs/" |
      while read -r ref sha date; do
        if git merge-base --is-ancestor "$ref^" HEAD 2>/dev/null; then scope="this-branch"; else scope="other"; fi
        case "$ref" in *-full | *-delta) ;; *) scope="$scope partial" ;; esac
        echo "${ref#refs/} $sha $date $scope"
      done
    { ls "$notes_dir"/*.md 2>/dev/null || true; } | sed 's/^/note: /'
    ;;
  delta)
    base_or_stop "${1:-}"
    current="$(snapshot)"
    echo "delta $base -> $current"
    git diff --stat "$base" "$current"
    ;;
  diff)
    base=""
    if [ $# -gt 0 ] && [ "$1" != "--" ]; then base="$1"; shift; fi
    if [ "${1:-}" = "--" ]; then shift; fi
    base_or_stop "$base"
    git diff "$base" "$(snapshot)" -- "$@"
    ;;
  *) usage ;;
esac

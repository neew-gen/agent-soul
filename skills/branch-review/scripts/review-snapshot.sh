#!/usr/bin/env bash
# Review coverage snapshots: a reviewed working-tree state is stored as a commit under refs/branch-review/<id>.
# Local only (refs/branch-review/* is not pushed), survives git gc, includes uncommitted and untracked files.
set -euo pipefail

cmd="${1:-}"
git_dir="$(git rev-parse --git-dir)"
notes_dir="$git_dir/branch-review"
mkdir -p "$notes_dir"

snapshot() {
  local tmp_index
  tmp_index="$(mktemp)"
  rm -f "$tmp_index"
  cp "$git_dir/index" "$tmp_index"
  GIT_INDEX_FILE="$tmp_index" git add -A
  local tree
  tree="$(GIT_INDEX_FILE="$tmp_index" git write-tree)"
  rm -f "$tmp_index"
  git commit-tree "$tree" -p HEAD -m "branch-review snapshot"
}

# Latest complete snapshot of the current branch: id ends with -full or -delta (partial scopes never count as reviewed),
# and its parent commit must be an ancestor of HEAD (skips other branches and pre-rebase history).
last_ref() {
  local ref
  for ref in $(git for-each-ref --sort=-creatordate --format='%(refname)' refs/branch-review/); do
    case "$ref" in *-full | *-delta) ;; *) continue ;; esac
    if git merge-base --is-ancestor "$ref^" HEAD 2>/dev/null; then
      echo "$ref"
      return
    fi
  done
}

case "$cmd" in
  current)
    snapshot
    ;;
  save)
    id="${2:?usage: save <id> [snapshot-sha]}"
    sha="${3:-$(snapshot)}"
    git update-ref "refs/branch-review/$id" "$sha"
    echo "refs/branch-review/$id $sha"
    ;;
  last)
    last_ref
    ;;
  list)
    git for-each-ref --sort=creatordate --format='%(refname) %(objectname:short) %(creatordate:iso)' refs/branch-review/ |
      while read -r ref sha date; do
        if git merge-base --is-ancestor "$ref^" HEAD 2>/dev/null; then scope="this-branch"; else scope="other"; fi
        case "$ref" in *-full | *-delta) ;; *) scope="$scope partial" ;; esac
        echo "${ref#refs/} $sha $date $scope"
      done
    ls "$notes_dir"/*.md 2>/dev/null | sed 's/^/note: /' || true
    ;;
  delta)
    base="${2:-$(last_ref)}"
    [ -n "$base" ] || { echo "no saved review snapshot" >&2; exit 1; }
    current="$(snapshot)"
    echo "delta $base -> $current"
    git diff --stat "$base" "$current"
    ;;
  diff)
    shift
    base="$(last_ref)"
    if [ "${1:-}" != "" ] && [ "${1:-}" != "--" ]; then base="$1"; shift; fi
    [ -n "$base" ] || { echo "no saved review snapshot for this branch" >&2; exit 1; }
    [ "${1:-}" = "--" ] && shift
    current="$(snapshot)"
    git diff "$base" "$current" -- "$@"
    ;;
  notes-dir)
    echo "$notes_dir"
    ;;
  *)
    echo "usage: review-snapshot.sh current|save <id> [sha]|last|list|delta [ref]|diff [ref] [-- paths]|notes-dir" >&2
    exit 1
    ;;
esac

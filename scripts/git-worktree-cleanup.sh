#!/usr/bin/env bash
# Usage: ./clean-worktrees.sh [--remove] [keep-branch ...]
# Dry run by default. Removes merged worktrees and their local branches.
set -u

remove=0
if [ "${1:-}" = "--remove" ]; then remove=1; shift; fi
keep=" develop $* "

git fetch origin develop --quiet
main=$(git rev-parse --show-toplevel)
merged=$(git branch --merged origin/develop --format='%(refname:short)')

path=""; branch=""
while IFS= read -r line; do
  case "$line" in
    "worktree "*) path="${line#worktree }"; branch="" ;;
    "branch "*)   branch="${line#branch refs/heads/}" ;;
    "")
      if [ -n "$branch" ] && [ "$path" != "$main" ] \
         && printf '%s\n' "$merged" | grep -qxF -- "$branch" \
         && [[ "$keep" != *" $branch "* ]]; then
        if [ "$remove" = 1 ]; then
          if git worktree remove "$path"; then
            git branch -d "$branch"
          else
            echo "SKIPPED $branch (git refused, probably uncommitted changes)"
          fi
        else
          echo "WOULD REMOVE $branch ($path)"
        fi
      fi
      ;;
  esac
done < <(git worktree list --porcelain; echo)

git worktree prune
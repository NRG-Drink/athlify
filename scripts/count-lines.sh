#!/usr/bin/env bash
# Counts the lines in all files tracked by git, grouped by their paths and names.
# The code total leaves out docs, config, translations, data, lockfiles and generated files.
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

git ls-files -z |
  while IFS= read -r -d '' file; do
    if [[ -f $file ]]; then printf '%s\0' "$file"; fi
  done |
  xargs -0 awk '
    FNR == 1 {
      path = FILENAME
      group = ""
      if (path !~ /\.(cs|ts|tsx|js|jsx|mjs|css|scss|html|ps1|sh|sql|yml|yaml|json|md|graphql|csproj|props|slnx)$/) group = ""
      else if (path ~ /(package-lock\.json|pnpm-lock|yarn\.lock)$/) group = "Lockfiles"
      else if (path ~ /(\/Migrations\/|\/__generated__\/|\/generated\/|\.g\.cs$|\.Designer\.cs$|\.generated\.|schema\.graphql$)/) group = "Generated"
      else if (path ~ /\.md$/) group = "Docs"
      else if (path ~ /\.(json|yml|yaml|csproj|props|slnx)$/) group = "Config, translations, data"
      else {
        side = path ~ /^src\/frontend\// ? "frontend" : path ~ /^src\/backend\// ? "backend" : "scripts and other"
        kind = path ~ /(\.test\.|\.spec\.|\.Tests\/|\/test\/|\/tests\/|__tests__)/ ? "tests" : "app"
        group = "Code: " side " " kind
      }
      if (group != "") print "file\t" group
    }
    group != "" {
      print "line\t" group "\t" ($0 ~ /^[ \t\r]*$/ ? 0 : 1)
    }
  ' |
  awk -F '\t' '
    $1 == "file" { files[$2]++ }
    $1 == "line" { lines[$2]++; filled[$2] += $3 }
    END {
      for (group in files) printf "%s\t%d\t%d\t%d\n", group, files[group], lines[group], filled[group]
    }
  ' |
  LC_ALL=C sort |
  awk -F '\t' '
    function row(name, count, all, filled) { printf "%-32s %6s %8s %9s\n", name, count, all, filled }
    BEGIN { row("Group", "Files", "Lines", "NonBlank") }
    { row($1, $2, $3, $4) }
    $1 ~ /^Code:/ { count += $2; all += $3; filled += $4 }
    END { row("Code total", count, all, filled) }
  '

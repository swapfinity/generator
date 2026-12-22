#!/usr/bin/env bash
# Prints the version of the current commit in the format v<year>.<month>.<counter>, e.g. v26.12.3
# The counter starts at 1 each month and is based on the existing git tags.
set -euo pipefail

version_pattern='^v[0-9]+\.[0-9]+\.[0-9]+$'

current=$(git tag --points-at HEAD | grep -E "$version_pattern" | sort -V | tail -n 1 || true)
if [[ -n "$current" ]]; then
	echo "$current"
	exit 0
fi

prefix="v$(date -u +%y.%-m)."
latest=$(git tag --list "$prefix*" | grep -E "$version_pattern" | sort -V | tail -n 1 || true)
counter=${latest#"$prefix"}
echo "$prefix$((${counter:-0} + 1))"

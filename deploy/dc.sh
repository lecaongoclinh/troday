#!/usr/bin/env bash
set -euo pipefail
deploy_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
project_dir="$(dirname -- "$deploy_dir")"
files=(-f "$project_dir/compose.production.yaml")
version="${TRODAY_CANDIDATE:-}"
if [[ -z "$version" && -f "$project_dir/.cache/cd/current" ]]; then
  version="$(cat "$project_dir/.cache/cd/current")"
fi
if [[ -n "$version" && "$version" != bootstrap ]]; then
  [[ "$version" =~ ^[a-f0-9]{40}$ ]] || { echo "Invalid release" >&2; exit 1; }
  files+=(-f "$project_dir/.cache/cd/releases/$version/images.json")
fi
exec docker compose --project-directory "$project_dir" \
  --env-file "$deploy_dir/.env" "${files[@]}" "$@"

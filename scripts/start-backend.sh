#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
command -v java >/dev/null 2>&1 || { echo "Java 21 or newer is required." >&2; exit 1; }
command -v mvn >/dev/null 2>&1 || { echo "Apache Maven is required." >&2; exit 1; }

cd "$repo_root/backend"
exec mvn spring-boot:run

#!/usr/bin/env bash
# Despliega todos los Workers: primero cada dominio de mcps/, al final el gateway
# (el gateway falla si un dominio de sus Service Bindings no existe).
# Si un test o type-check falla, se detiene sin desplegar lo que sigue.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"

node "$root/scripts/okf-check.mjs" "$root/data"
(cd "$root/backend" && npm ci && npm test)

deploy() {
	echo "==> $(basename "$1")"
	(cd "$1" && npm ci && npm test && npm run type-check && npm run deploy)
}

for dir in "$root"/mcps/*/; do
	[ "$(basename "$dir")" = gateway ] || deploy "$dir"
done
deploy "$root/mcps/gateway"

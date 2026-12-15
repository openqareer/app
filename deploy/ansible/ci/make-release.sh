#!/usr/bin/env bash
# Тестовый выпуск для CI: сервер отвечает своим SHA на /health. С флагом bad сервер не стартует.
#   make-release.sh <40hex> <каталог> [bad]   → <каталог>/<sha>.tar.gz и <sha>.sha256
set -euo pipefail
sha="$1"; out="$2"; bad="${3:-good}"
[[ "$sha" =~ ^[0-9a-f]{40}$ ]]
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
printf '%s\n' "$sha" > "$work/health"
echo '<!doctype html><title>ci</title>' > "$work/index.html"
if [[ "$bad" == bad ]]; then
  echo 'process.exit(1)' > "$work/server.mjs"
else
  cat > "$work/server.mjs" <<'J'
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const sha = readFileSync(new URL('./health', import.meta.url), 'utf8').trim();
createServer((req, res) => { res.end(req.url === '/health' ? sha : 'ok'); })
  .listen(Number(process.env.OPENQAREER_PORT), process.env.OPENQAREER_HOST);
J
fi
echo 'setInterval(() => {}, 1 << 30)' > "$work/maintenance.mjs"; echo 'setInterval(() => {}, 1 << 30)' > "$work/vacancy-mechanics-worker.mjs"
mkdir -p "$out"
tar -C "$work" -czf "$out/$sha.tar.gz" .
sha256sum "$out/$sha.tar.gz" | awk '{print $1}' > "$out/$sha.sha256"

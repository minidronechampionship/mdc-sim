#!/usr/bin/env bash
# Despliega mdc-sim en Cloudflare: bash mdc/deploy/deploy.sh staging|production
# Sube exactamente lo commiteado en la rama del mismo nombre (git archive), no la carpeta de trabajo:
# así no se cuelan los masters de música, node_modules ni cambios sin commitear.
# Fuera: .loop (registros de las revisiones de Mathew), .claude y prompts, que no hacen falta para volar.
set -euo pipefail
env="${1:-}"
case "$env" in staging|production) ;; *) echo "uso: $0 staging|production"; exit 1 ;; esac
root="$(git rev-parse --show-toplevel)"
cd "$root"
git fetch -q origin "$env"
rm -rf .deploy/site && mkdir -p .deploy/site
git archive "origin/$env" | tar -x -C .deploy/site
rm -rf .deploy/site/.loop .deploy/site/.claude .deploy/site/prompts
test -f .deploy/site/dist/sim.wasm && test -f .deploy/site/tests/lib/simmod.js && test -f .deploy/site/mdc/load.html
echo "$env: $(git rev-parse --short "origin/$env") · $(find .deploy/site -type f | wc -l) archivos"
npx --yes wrangler@4.152.0 deploy --config mdc/deploy/wrangler.jsonc --env "$env"

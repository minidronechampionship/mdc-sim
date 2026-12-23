#!/usr/bin/env bash
# Despliega mdc-sim en Cloudflare: bash mdc/deploy/deploy.sh staging|production
# Sube exactamente lo commiteado en la rama de despliegue <env>_deploy (git archive), no la carpeta de trabajo:
# así no se cuelan los masters de música, node_modules ni cambios sin commitear.
# Fuera: .loop (registros de las revisiones de Mathew), .claude y prompts, que no hacen falta para volar.
set -euo pipefail
env="${1:-}"
case "$env" in staging|production) ;; *) echo "uso: $0 staging|production"; exit 1 ;; esac
root="$(git rev-parse --show-toplevel)"
cd "$root"
# En GitHub Actions (.github/workflows/deploy.yml) DEPLOY_REF=HEAD: el commit del push, ya descargado.
ref="${DEPLOY_REF:-origin/${env}_deploy}"
if [ -z "${DEPLOY_REF:-}" ]; then git fetch -q origin "${env}_deploy"; fi
rm -rf .deploy/site .deploy/sim && mkdir -p .deploy/site
git archive "$ref" | tar -x -C .deploy/site
rm -rf .deploy/site/.loop .deploy/site/.claude .deploy/site/prompts
# En pruebas, qué commit se sirve y cuándo se publicó: el título lo enseña (src/mdc/mdc.js, showBuild).
if [ "$env" = staging ]; then
  printf '{"commit":"%s","fecha":"%s"}\n' "$(git rev-parse --short=7 "$ref")" "$(TZ=Europe/Madrid date '+%d/%m %H:%M')" > .deploy/site/mdc/build.json
fi
# Lo mismo otra vez en /sim/, que es donde lo carga la web de la MDC en las gafas (rutas de wrangler.jsonc). Repetido y no
# servido por el Worker de la web: los archivos estáticos no cuentan para el límite diario de Cloudflare. Fuera de buscadores.
mkdir .deploy/sim && cp -r .deploy/site/. .deploy/sim/ && mv .deploy/sim .deploy/site/sim
printf '/sim/*\n  X-Robots-Tag: noindex, nofollow\n' > .deploy/site/_headers
test -f .deploy/site/dist/sim.wasm && test -f .deploy/site/tests/lib/simmod.js && test -f .deploy/site/mdc/load.html
echo "$env: $(git rev-parse --short "$ref") · $(find .deploy/site -type f | wc -l) archivos"
npx --yes wrangler@4.152.0 deploy --config mdc/deploy/wrangler.jsonc --env "$env"

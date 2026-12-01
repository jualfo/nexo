#!/usr/bin/env bash
# Actualiza Nexo en el VPS: trae el último código, instala, compila, migra y recarga PM2.
# Lo corre GitHub Actions en cada push a main (ver .github/workflows/deploy.yml).
# También se puede correr a mano:  bash /home/nexo.famjimenez.tech/public_html/deploy/update.sh
set -euo pipefail

APP_DIR="${APP_DIR:-/home/nexo.famjimenez.tech/public_html}"
cd "$APP_DIR"

# La carpeta pertenece al usuario del sitio en CyberPanel; git debe confiar en ella al correr como root.
git config --global --get-all safe.directory 2>/dev/null | grep -qxF "$APP_DIR" || git config --global --add safe.directory "$APP_DIR"
SITE_OWNER="$(stat -c '%U:%G' "$APP_DIR")"
fix_owner() { [ "$SITE_OWNER" != "root:root" ] && chown -R "$SITE_OWNER" "$APP_DIR" || true; }
trap fix_owner EXIT

export NODE_ENV=production
BEFORE="$(git rev-parse HEAD)"

if [ -n "${REPO_URL:-}" ]; then
  git fetch "$REPO_URL" main
else
  git fetch origin main
fi
git reset --hard FETCH_HEAD
AFTER="$(git rev-parse HEAD)"
echo "▸ $BEFORE → $AFTER"

# Instala solo si cambiaron las dependencias (o falta node_modules)
if [ ! -d node_modules ] || ! git diff --quiet "$BEFORE" "$AFTER" -- package.json package-lock.json 2>/dev/null; then
  echo "▸ Instalando dependencias"
  NODE_ENV=development npm install --no-audit --no-fund
fi

echo "▸ Compilando"
if ! npm run build; then
  echo "✗ La compilación falló. Vuelvo a la versión anterior ($BEFORE)."
  git reset --hard "$BEFORE"
  npm run build
  pm2 reload nexo --update-env || true
  exit 1
fi

echo "▸ Migrando base de datos"
npm run db:migrate

echo "▸ Recargando la app"
if pm2 describe nexo >/dev/null 2>&1; then
  pm2 reload nexo --update-env
else
  pm2 start ecosystem.config.cjs
fi
pm2 save >/dev/null

sleep 3
code="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3000/login || true)"
echo "▸ App local: $code"
[ "$code" = "200" ]

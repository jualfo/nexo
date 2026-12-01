#!/usr/bin/env bash
# Despliegue de Nexo en un VPS Linux.
#
#   Primera vez:  sudo bash deploy.sh nexo.tudominio.com
#   Actualizar:   sudo bash deploy.sh nexo.tudominio.com
#
# Qué hace: instala Node 22 y PM2 si faltan, clona o actualiza el repo,
# crea .env la primera vez (con base MySQL y usuario propios), compila,
# aplica el esquema, arranca con PM2 y publica el subdominio con
# Nginx + certificado SSL (Let's Encrypt). En un servidor WHM/cPanel
# se salta Nginx y te dice cómo enlazar el subdominio desde cPanel.
set -euo pipefail

DOMAIN="${1:?Uso: sudo bash deploy.sh nexo.tudominio.com}"
REPO="${REPO:-https://github.com/jualfo/nexo.git}"
APP_DIR="${APP_DIR:-/home/nexo.famjimenez.tech/public_html}"
PORT="${PORT:-3000}"
DB_NAME="${DB_NAME:-nexo}"
DB_USER="${DB_USER:-nexo_user}"

say() { printf "\n\033[1;32m▸ %s\033[0m\n" "$*"; }

# ── Node + PM2
if ! command -v node >/dev/null || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 20 ]; then
  say "Instalando Node.js 22"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
command -v pm2 >/dev/null || { say "Instalando PM2"; npm install -g pm2; }
command -v git >/dev/null || apt-get install -y git

# ── Código
if [ -d "$APP_DIR/.git" ]; then
  say "Actualizando código"
  git -C "$APP_DIR" pull --ff-only
else
  say "Clonando $REPO"
  mkdir -p "$(dirname "$APP_DIR")"
  git clone "$REPO" "$APP_DIR"
fi
cd "$APP_DIR"

# ── .env y base de datos (solo la primera vez)
if [ ! -f .env ]; then
  say "Creando base MySQL y .env"
  DB_PASS="$(openssl rand -hex 16)"
  ADMIN_PASS="$(openssl rand -base64 12 | tr -d '/+=')"
  read -rp "Correo del usuario administrador: " ADMIN_EMAIL
  read -rp "Nombre del administrador: " ADMIN_NAME
  mysql -e "CREATE DATABASE IF NOT EXISTS \`$DB_NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
            CREATE USER IF NOT EXISTS '$DB_USER'@'localhost' IDENTIFIED BY '$DB_PASS';
            ALTER USER '$DB_USER'@'localhost' IDENTIFIED BY '$DB_PASS';
            GRANT ALL PRIVILEGES ON \`$DB_NAME\`.* TO '$DB_USER'@'localhost'; FLUSH PRIVILEGES;"
  cat > .env <<EOF
DATABASE_URL=mysql://$DB_USER:$DB_PASS@127.0.0.1:3306/$DB_NAME
SESSION_SECRET=$(openssl rand -base64 48 | tr -d '\n')
NEXT_PUBLIC_CURRENCY=DOP
NEXT_PUBLIC_LOCALE=es-DO
SEED_NAME=$ADMIN_NAME
SEED_EMAIL=$ADMIN_EMAIL
SEED_PASSWORD=$ADMIN_PASS
SEED_DEMO=true
PORT=$PORT
EOF
  chmod 600 .env
  FIRST_RUN=1
fi

# ── Build
say "Instalando dependencias y compilando"
if [ -f package-lock.json ]; then npm ci; else npm install; fi
npm run build
npm run db:migrate
if [ "${FIRST_RUN:-0}" = "1" ]; then
  npm run db:seed
fi

# ── PM2
say "Arrancando con PM2"
sed -i "s/start -p [0-9]*/start -p $PORT/" ecosystem.config.cjs
pm2 startOrReload ecosystem.config.cjs --update-env
pm2 save
pm2 startup systemd -u root --hp /root >/dev/null 2>&1 || true

# ── Proxy web
if [ -d /usr/local/lsws ] || [ -d /usr/local/CyberCP ]; then
  say "CyberPanel / OpenLiteSpeed detectado: no instalo Nginx"
  if systemctl is-active --quiet nginx 2>/dev/null; then systemctl disable --now nginx || true; fi
  cat <<EOF
Para publicar $DOMAIN en CyberPanel:
  1. Websites > Create Website: $DOMAIN  (y SSL > Manage SSL > emitir)
  2. Websites > $DOMAIN > Manage > vHost Conf, agrega al final:
        extprocessor nexo {
          type                    proxy
          address                 127.0.0.1:$PORT
          maxConns                100
          initTimeout             60
          retryTimeout            0
          respBuffer              0
        }
  3. Rewrite Rules del mismo sitio:
        RewriteEngine On
        RewriteRule ^(.*)\$ http://nexo/\$1 [P,L]
  4. systemctl restart lsws
EOF
elif [ -d /usr/local/cpanel ]; then
  say "Servidor WHM/cPanel detectado: no toco Apache"
  cat <<EOF
Para publicar $DOMAIN en cPanel:
  1. Crea el subdominio $DOMAIN en cPanel (Dominios) y emite AutoSSL.
  2. En WHM > Apache Configuration > Include Editor, o en
     /etc/apache2/conf.d/userdata/ssl/2_4/<usuario>/$DOMAIN/proxy.conf, agrega:
        ProxyPreserveHost On
        ProxyPass / http://127.0.0.1:$PORT/
        ProxyPassReverse / http://127.0.0.1:$PORT/
  3. /scripts/rebuildhttpdconf && /scripts/restartsrv_httpd
EOF
else
  command -v nginx >/dev/null || { say "Instalando Nginx"; apt-get install -y nginx; }
  say "Configurando Nginx para $DOMAIN"
  sed -e "s/__DOMAIN__/$DOMAIN/g" -e "s/__PORT__/$PORT/g" deploy/nginx.conf > "/etc/nginx/sites-available/$DOMAIN"
  ln -sf "/etc/nginx/sites-available/$DOMAIN" "/etc/nginx/sites-enabled/$DOMAIN"
  nginx -t && systemctl reload nginx
  if ! command -v certbot >/dev/null; then apt-get install -y certbot python3-certbot-nginx; fi
  certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos --register-unsafely-without-email --redirect || \
    echo "⚠ No se pudo emitir el certificado. Revisa que el registro DNS de $DOMAIN apunte a este servidor."
fi

say "Listo: https://$DOMAIN"
if [ "${FIRST_RUN:-0}" = "1" ]; then
  echo "Usuario: $ADMIN_EMAIL"
  echo "Contraseña inicial: $ADMIN_PASS   (guárdala; también está en $APP_DIR/.env)"
fi

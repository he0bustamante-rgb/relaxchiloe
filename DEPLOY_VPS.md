# Despliegue de RelaxChiloé en VPS Ubuntu (Node.js + SQLite + PM2 + Caddy)

## 1. Requisitos previos en el VPS (Ubuntu 22.04 / 24.04)
```bash
sudo apt update && sudo apt upgrade -y
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs build-essential sqlite3 caddy
sudo npm install -g pm2
```

## 2. Subir el proyecto e instalar dependencias
```bash
mkdir -p /var/www/relaxchiloe
# Sube los archivos del proyecto a /var/www/relaxchiloe
cd /var/www/relaxchiloe
npm install
```

## 3. Configurar variables de entorno privadas (`.env`)
Crea el archivo `.env` en `/var/www/relaxchiloe/.env` (nunca lo subas a Git):
```bash
cp .env.example .env
nano .env
```
Completa los valores reales:
- `PORT=4000`
- `JWT_SECRET=` (genera uno con `openssl rand -hex 32`)
- `ADMIN_EMAIL=` (tu correo de administrador propietario)
- `ADMIN_PASSWORD=` (tu contraseña segura; en `.env` se escribe directa sin comillas)
- `ALERT_WEBHOOK_URL=` (opcional: webhook de Telegram/Discord/Slack para denuncias urgentes)

Protege los permisos del archivo `.env`:
```bash
chmod 600 .env
```

## 4. Compilar frontend e iniciar con PM2
```bash
npm run build
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
```
Verifica que el servidor responda:
```bash
curl http://127.0.0.1:4000/api/health
```

## 5. Configurar HTTPS automático con Caddy
Edita `Caddyfile` reemplazando `tudominio.cl` por tu dominio real (con registro DNS `A` apuntando a la IP del VPS):
```bash
sudo cp Caddyfile /etc/caddy/Caddyfile
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

## 6. Firewall y Respaldo Diario de SQLite
```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```
Agrega un respaldo diario de `/var/www/relaxchiloe/data/relaxchiloe.db` en `crontab -e`:
```cron
0 4 * * * sqlite3 /var/www/relaxchiloe/data/relaxchiloe.db ".backup '/var/backups/relaxchiloe-$(date +\%F).db'"
```

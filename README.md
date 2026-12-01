# Nexo

Un solo sistema con tres módulos:

| Módulo | Viene de | Fase 1 |
|---|---|---|
| **Mi día** | Crestly | Hoy: tareas, foco (Pomodoro), hábitos, metas, bienestar, gráfico de foco |
| **Negocio** | Invelo | Resumen: cobrado, por cobrar, vencido, cotizaciones, salud de cobros, facturas recientes, mejores clientes |
| **Finanzas** | Verdelo | Resumen: saldo, cuentas que giran, entradas/salidas, gasto vs presupuesto, metas de ahorro, movimientos |

Shell común: login, menú lateral, buscador ⌘K, modo claro/oscuro y barra inferior en el celular.

## Stack

- Next.js 15 (App Router, Server Actions) + React 19
- Tailwind CSS 4 con tokens propios, componentes al estilo de [Arc](https://uiarc.dev) (`motion`, `cmdk`)
- MySQL 8 con `mysql2` (SQL directo, sin ORM)
- Sesión propia con JWT firmado (`jose`) en cookie httpOnly, contraseñas con `bcryptjs`

## Desarrollo local

```bash
cp .env.example .env      # completa DATABASE_URL, SESSION_SECRET y SEED_*
npm install
npm run db:migrate
npm run db:seed           # crea tu usuario (+ datos de ejemplo si SEED_DEMO=true)
npm run dev
```

Componentes de Arc: `npx shadcn@latest add @uiarc/<componente>` (ver uiarc.dev). Los componentes en `src/components/ui` siguen la misma API y se pueden reemplazar uno a uno.

## Despliegue en VPS

```bash
curl -fsSL https://raw.githubusercontent.com/jualfo/nexo/main/deploy/deploy.sh -o deploy.sh   # si el repo es privado, clónalo y usa deploy/deploy.sh
sudo bash deploy.sh nexo.tudominio.com
```

El script instala Node 22 + PM2, crea la base MySQL y el `.env`, compila, arranca con PM2 y publica el subdominio con Nginx + SSL. En WHM/cPanel imprime los pasos para enlazar el subdominio por Apache. Para actualizar, vuelve a correrlo.

## Estructura

```
src/app/login              entrar / salir
src/app/(app)/dia          Mi día
src/app/(app)/negocio      Negocio
src/app/(app)/finanzas     Finanzas
src/components/shell       menú lateral, barra superior, ⌘K, barra móvil
src/components/ui          botones, tarjetas, progreso, insignias
db/schema.sql              esquema MySQL
scripts/                   migrate + seed
deploy/                    deploy.sh + nginx
```

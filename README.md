# Catálogo textil con Docker

Aplicación web de catálogo textil: frontend estático + API REST (Node.js/Express) + base de datos PostgreSQL. El catálogo de tejidos se obtiene de la API externa de ES-TELA; usuarios, carritos y pedidos se guardan en PostgreSQL.

Las imágenes están publicadas en GitHub Container Registry:

- `ghcr.io/marcfrances12/catalogo-frontend:1.0`: el frontend
- `ghcr.io/marcfrances12/catalogo-backend:1.0`: la API
- `ghcr.io/marcfrances12/catalogo-db:1.0`: PostgreSQL 16 con las tablas ya creadas

## Requisitos

Solo **Git** y **Docker** con Docker Compose (en Windows y Mac, Docker Desktop abierto). No hace falta instalar Node.js ni PostgreSQL.

## Puesta en marcha

```bash
git clone https://github.com/Marcfrances12/catalogo-docker.git
cd catalogo-docker
cp .env.example .env
```

> En Windows (CMD) usa `copy .env.example .env`. En PowerShell, `cp` funciona.

Edita `.env` y rellena:

| Variable | Qué poner |
|---|---|
| `POSTGRES_USER` | Un usuario para la base de datos (por ejemplo `estela`) |
| `POSTGRES_PASSWORD` | Una contraseña (evita los caracteres `@ : / ? #`) |
| `ESTELA_CLI` | Tu identificador de cliente de la API de ES-TELA |
| `ESTELA_APIKEY` | Tu clave de la API de ES-TELA |
| `JWT_SECRET` | Un texto aleatorio de al menos 16 caracteres |

Las credenciales de ES-TELA no están en el repositorio: pídeselas a quien te pasó el proyecto.

Descarga las imágenes y arranca:

```bash
docker compose pull
docker compose up -d
docker compose ps
```

Espera a que `db` figure como `healthy`. Después abre:

- Aplicación: http://localhost:4200
- API: http://localhost:3000/api

## Crear un administrador (opcional)

Primero regístrate en la aplicación. Después convierte ese usuario en administrador:

```bash
docker compose exec backend node src/scripts/make-admin.js correo@ejemplo.com
```

## Parar

```bash
docker compose down      # para y borra los contenedores (los datos se conservan)
docker compose down -v   # además BORRA los datos de la base de datos
```

## Arquitectura

```
Navegador ──> frontend (:4200)
Navegador ──> backend  (:3000) ──> db (PostgreSQL, solo accesible dentro de la red de Docker)
```

PostgreSQL no publica ningún puerto: solo el backend puede conectarse a él. Los datos se guardan en el volumen `datos-postgres`.

## Problemas habituales

- **`required variable ... is missing`**: falta alguna variable en `.env`, o el archivo no está en la raíz del proyecto.
- **`port is already allocated`**: algo usa el puerto 3000 o 4200. Cierra otras instancias de la app.
- **`denied` o `unauthorized` al hacer `pull`**: las imágenes en ghcr.io no son públicas. Pídele al autor que las haga públicas.
- **`no matching manifest for linux/arm64`**: las imágenes están construidas para amd64 y no funcionan en un Mac con chip Apple.

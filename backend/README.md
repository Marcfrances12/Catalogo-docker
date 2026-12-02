# backend_esTelaCat

Backend del catálogo textil. Usa la API de ES-TELA para el catálogo y PostgreSQL para carritos y pedidos.

## Puesta en marcha

1. Instalar dependencias:

   ```
   npm install
   ```

2. Crear `.env` a partir de `.env.example` y rellenar `ESTELA_CLI`, `ESTELA_APIKEY`, `DATABASE_URL` y `JWT_SECRET` (mínimo 16 caracteres). En PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Crear las tablas en PostgreSQL (la base de datos tiene que existir):

   ```
   npm run db:migrate
   ```

4. Arrancar la API (puerto 3000):

   ```
   npm run dev
   ```

El frontend está en `../frontend_esTelaCat` y se arranca aparte (puerto 4200). `CORS_ORIGIN` debe ser `http://localhost:4200`.

## Endpoints

### Autenticación

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| POST | `/api/auth/register` | Público | Registra un usuario y devuelve usuario y token |
| POST | `/api/auth/login` | Público | Inicia sesión y devuelve usuario y token |
| GET | `/api/auth/me` | Autenticado | Devuelve el usuario del token |
| GET | `/api/auth/users` | Solo admin | Lista usuarios sin exponer contraseñas |

Para las rutas protegidas, enviar `Authorization: Bearer <token>`.

### Catálogo (público)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/catalog/familias` | Familias y subfamilias |
| GET | `/api/catalog/subfamilias/:ref/productos` | Productos de una subfamilia |
| GET | `/api/catalog/productos/:ref` | Producto con tallas, colores y variantes (precio y stock) |
| GET | `/api/catalog/articulos/:id` | Artículo concreto (talla y color) |

### Carrito (anónimo, identificado por `cartId`)

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/carts` | Crea un carrito. Devuelve `{ cartId }` |
| GET | `/api/carts/:cartId` | Ver el carrito con precios y stock actuales |
| POST | `/api/carts/:cartId/items` | Añadir `{ "articleId": "11004", "quantity": 2 }` |
| PATCH | `/api/carts/:cartId/items/:articleId` | Cambiar cantidad `{ "quantity": 3 }` |
| DELETE | `/api/carts/:cartId/items/:articleId` | Quitar artículo |

### Compra

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/carts/:cartId/checkout` | Crea el pedido, guarda precios y vacía el carrito. Devuelve 409 si falta stock |

## Notas

- El `cartId` debe guardarlo el frontend (por ejemplo en `localStorage`).
- `disponible` de ES-TELA: 0 = sin stock, 1-24 = unidades exactas, 25 = 25 o más.
- El stock no se descuenta en ES-TELA porque su API es solo de lectura.
- El precio mostrado es `pvp`. Pendiente confirmar si incluye IVA.

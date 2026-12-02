CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  nombre         TEXT NOT NULL,
  role           TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS carts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cart_items (
  cart_id     UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  article_id  TEXT NOT NULL,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (cart_id, article_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id          SERIAL PRIMARY KEY,
  cart_id     UUID REFERENCES carts(id) ON DELETE SET NULL,
  total       NUMERIC(10, 2) NOT NULL,
  status      TEXT NOT NULL DEFAULT 'preparando',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  order_id      INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  article_id    TEXT NOT NULL,
  product_ref   TEXT,
  descripcion   TEXT,
  talla         TEXT,
  color         TEXT,
  unit_price    NUMERIC(10, 2) NOT NULL,
  quantity      INTEGER NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (order_id, article_id)
);

-- Ligar los carritos (y por tanto los pedidos) al usuario que los creó.
-- IF NOT EXISTS permite volver a ejecutar la migración sobre una BD ya creada.
ALTER TABLE carts
  ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;

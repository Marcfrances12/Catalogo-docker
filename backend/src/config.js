require('dotenv').config();
const { z } = require('zod');

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGIN: z.string().default('*'),
  ESTELA_CLI: z.string().min(1),
  ESTELA_APIKEY: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  CACHE_TTL_SECONDS: z.coerce.number().int().nonnegative().default(600),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default('2h'),
});

const env = schema.parse(process.env);

module.exports = {
  port: env.PORT,
  corsOrigin: env.CORS_ORIGIN,
  databaseUrl: env.DATABASE_URL,
  cacheTtlMs: env.CACHE_TTL_SECONDS * 1000,
  jwt: {
    secret: env.JWT_SECRET,
    expiresIn: env.JWT_EXPIRES_IN,
  },
  estela: {
    baseUrl: 'https://www.es-tela.com/api/',
    cli: env.ESTELA_CLI,
    apikey: env.ESTELA_APIKEY,
  },
};

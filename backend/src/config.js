import 'dotenv/config'
import { z } from 'zod'

const configSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().url(),
  DIRECT_URL: z.string().url(),
  SESSION_COOKIE_NAME: z.string().default('medfinder_session'),
  SMTP_URL: z.string().default(''),
  SMTP_FROM: z.string().default('MedFinder <no-reply@medfinder.rw>'),
  APP_BASE_URL: z.string().url().default('http://localhost:5173'),
})

const parsed = configSchema.safeParse(process.env)
if (!parsed.success) {
  console.error('Backend configuration is incomplete. Check backend/.env against backend/.env.example.')
  process.exit(1)
}

export const config = {
  ...parsed.data,
  allowedOrigins: parsed.data.CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean),
  sessionLifetimeMs: 7 * 24 * 60 * 60 * 1000,
}

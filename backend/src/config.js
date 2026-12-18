import 'dotenv/config'
import { z } from 'zod'

const onVercel = process.env.VERCEL === '1'
const frontendUrl = onVercel || process.env.NODE_ENV === 'production'
  ? 'https://medifinder00.vercel.app'
  : 'http://localhost:5173'

const configSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGIN: z.string().default(''),
  SESSION_COOKIE_NAME: z.string().default('medfinder_session'),
  SMTP_URL: z.string().default(''),
  SMTP_FROM: z.string().default('MedFinder <no-reply@medfinder.rw>'),
  APP_BASE_URL: z.string().url().default(frontendUrl),
})

const parsed = configSchema.safeParse({
  ...process.env,
  NODE_ENV: onVercel ? 'production' : process.env.NODE_ENV,
})
if (!parsed.success) {
  throw new Error(`Invalid backend settings: ${parsed.error.issues.map(issue => issue.path.join('.')).join(', ')}`)
}

// Prisma reads DATABASE_URL at runtime. DIRECT_URL is only needed for migrations.
export const config = {
  ...parsed.data,
  databaseConfigured: z.string().url().safeParse(process.env.DATABASE_URL).success,
  allowedOrigins: [
    new URL(parsed.data.APP_BASE_URL).origin,
    // Swagger UI sends the API's own origin when executing POST, PATCH and DELETE.
    parsed.data.NODE_ENV === 'production' ? 'https://medifinde01.vercel.app' : `http://localhost:${parsed.data.PORT}`,
    ...parsed.data.CORS_ORIGIN.split(',').map(origin => origin.trim().replace(/\/$/, '')).filter(Boolean),
  ],
  sessionLifetimeMs: 7 * 24 * 60 * 60 * 1000,
}

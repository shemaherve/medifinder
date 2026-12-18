import express from 'express'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import helmet from 'helmet'
import { config } from './config.js'
import './config/cloudinary.js'
import authRoutes from './routes/auth.js'
import pharmacyRoutes from './routes/pharmacy.js'
import catalogRoutes from './routes/catalog.js'
import reservationRoutes from './routes/reservations.js'
import adminRoutes from './routes/admin.js'
import docsRoutes from './routes/docs.js'
import uploadsRoutes from './routes/uploads.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'

export const app = express()
export default app

app.disable('x-powered-by')
if (process.env.VERCEL === '1') app.set('trust proxy', 1)
app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    if (!origin || config.allowedOrigins.includes(origin)) return callback(null, true)
    return callback(Object.assign(new Error('This origin is not allowed by CORS.'), { statusCode: 403 }))
  },
  credentials: true,
}))
app.use(express.json({ limit: '32kb' }))
app.use(cookieParser())

app.get('/', (_req, res) => res.json({ service: 'MedFinder API', health: '/api/health', docs: '/api/docs/' }))
app.use('/api/docs', docsRoutes)
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'private, no-store')
  if (config.databaseConfigured) return next()
  console.error('Missing or invalid DATABASE_URL in the backend environment.')
  res.status(503).json({ error: 'The database connection is not configured.' })
})
app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
app.use('/api/auth', authRoutes)
app.use('/api/catalog', catalogRoutes)
app.use('/api/pharmacy', pharmacyRoutes)
app.use('/api/reservations', reservationRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/uploads', uploadsRoutes)
app.use(notFound)
app.use(errorHandler)

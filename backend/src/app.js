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

app.disable('x-powered-by')
app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    if (!origin || config.allowedOrigins.includes(origin)) return callback(null, true)
    return callback(new Error('This origin is not allowed by CORS.'))
  },
  credentials: true,
}))
app.use(express.json({ limit: '32kb' }))
app.use(cookieParser())

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
app.use('/api/docs', docsRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/catalog', catalogRoutes)
app.use('/api/pharmacy', pharmacyRoutes)
app.use('/api/reservations', reservationRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/uploads', uploadsRoutes)
app.use(notFound)
app.use(errorHandler)

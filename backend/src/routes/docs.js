import { fileURLToPath } from 'node:url'
import express from 'express'
import swaggerUi from 'swagger-ui-express'
import { openapiDocument } from '../docs/openapi.js'

const router = express.Router()
// Refer to the directory explicitly so Vercel's function tracer includes the browser files.
const assets = fileURLToPath(new URL('../../public/api/docs/', import.meta.url))

router.get('/openapi.json', (_req, res) => res.json(openapiDocument))
router.use(express.static(assets, { index: false }))
router.get('/swagger-ui-init.js', swaggerUi.serve)
router.get('/', swaggerUi.setup(null, {
  swaggerUrl: '/api/docs/openapi.json',
  swaggerOptions: { validatorUrl: null },
  explorer: true,
  customSiteTitle: 'MedFinder API Documentation',
}))

export default router

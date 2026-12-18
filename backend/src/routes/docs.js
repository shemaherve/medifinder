import { Router } from 'express'
import swaggerUi from 'swagger-ui-express'
import { openapiDocument } from '../docs/openapi.js'

const router = Router()

router.get('/openapi.json', (_req, res) => res.json(openapiDocument))
router.use(swaggerUi.serve)
router.get('/', swaggerUi.setup(null, {
  swaggerUrl: '/api/docs/openapi.json',
  explorer: true,
  customSiteTitle: 'MedFinder API Documentation',
}))

export default router

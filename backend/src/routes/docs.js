import { Router } from 'express'
import swaggerUi from 'swagger-ui-express'
import { openapiDocument } from '../docs/openapi.js'

const router = Router()

router.get('/openapi.json', (_req, res) => res.json(openapiDocument))
router.use('/', swaggerUi.serve, swaggerUi.setup(openapiDocument, { explorer: true, customSiteTitle: 'MedFinder API Documentation' }))

export default router

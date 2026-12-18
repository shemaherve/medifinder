import { copyFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import swaggerDirectory from 'swagger-ui-dist/absolute-path.js'

// Vercel serves static assets from public/. Express supplies the page, init script and API spec.
const destination = new URL('../public/api/docs/', import.meta.url)
const assets = [
  'swagger-ui-bundle.js',
  'swagger-ui-standalone-preset.js',
  'swagger-ui.css',
  'favicon-16x16.png',
  'favicon-32x32.png',
  'swagger-ui-bundle.js.map',
  'swagger-ui-standalone-preset.js.map',
  'swagger-ui.css.map',
  'swagger-ui-bundle.js.LICENSE.txt',
  'swagger-ui-standalone-preset.js.LICENSE.txt',
  'LICENSE',
  'NOTICE',
]

await mkdir(destination, { recursive: true })
for (const asset of assets) {
  await copyFile(join(swaggerDirectory(), asset), new URL(asset, destination))
}

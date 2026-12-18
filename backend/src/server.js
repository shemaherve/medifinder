import { app } from './app.js'
import { config } from './config.js'
import { prisma } from './db.js'

const server = app.listen(config.PORT, () => {
  console.info(`MedFinder API listening on port ${config.PORT}`)
})

async function shutdown(signal) {
  console.info(`${signal} received; closing the API server.`)
  server.close(async () => {
    await prisma.$disconnect()
    process.exit(0)
  })
  setTimeout(() => process.exit(1), 10_000).unref()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

import { prisma } from '../db.js'
import { config } from '../config.js'
import { hashSessionToken } from '../utils/session.js'

export async function loadSession(req, _res, next) {
  try {
    const token = req.cookies?.[config.SESSION_COOKIE_NAME]
    if (!token) return next()

    const session = await prisma.session.findUnique({
      where: { tokenHash: hashSessionToken(token) },
      include: { user: { include: { pharmacyProfile: true } } },
    })
    if (!session) return next()
    if (session.expiresAt <= new Date() || !session.user.isActive) {
      await prisma.session.delete({ where: { id: session.id } })
      return next()
    }

    req.auth = { sessionId: session.id, user: session.user }
    next()
  } catch (error) {
    next(error)
  }
}

export function requireAuth(req, res, next) {
  if (!req.auth) return res.status(401).json({ error: 'Please sign in to continue.' })
  next()
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.auth) return res.status(401).json({ error: 'Please sign in to continue.' })
    if (req.auth.user.role !== role) return res.status(403).json({ error: 'You do not have access to this workspace.' })
    next()
  }
}

import { createHash, randomBytes } from 'node:crypto'
import { config } from '../config.js'

export const createSessionToken = () => randomBytes(32).toString('base64url')
export const hashSessionToken = (token) => createHash('sha256').update(token).digest('hex')

export const sessionCookieOptions = () => ({
  httpOnly: true,
  secure: config.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: config.sessionLifetimeMs,
})

export const clearSessionCookieOptions = () => ({
  httpOnly: true,
  secure: config.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
})

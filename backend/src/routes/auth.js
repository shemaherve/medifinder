import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { rateLimit } from 'express-rate-limit'
import { prisma } from '../db.js'
import { config } from '../config.js'
import { loadSession, requireAuth } from '../middleware/requireAuth.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { clearSessionCookieOptions, createSessionToken, hashSessionToken, sessionCookieOptions } from '../utils/session.js'
import { mailerReady, sendPasswordResetEmail } from '../services/mailer.js'

const router = Router()
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false })

const emailField = z.string().trim().email().max(254).transform((value) => value.toLowerCase())
const cloudinaryUrlField = z.string().url().max(500).refine((value) => {
  try { return new URL(value).hostname === 'res.cloudinary.com' && new URL(value).protocol === 'https:' } catch { return false }
}, 'Use a secure image URL returned by the MedFinder upload service.')
const passwordField = z.string().min(8, 'Password must be at least 8 characters.').max(72, 'Password must be 72 characters or fewer.')
const patientSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: emailField,
  password: passwordField,
  phone: z.string().trim().min(7).max(32),
  area: z.string().trim().max(120).optional().default(''),
})
const pharmacySchema = z.object({
  name: z.string().trim().min(2).max(120),
  businessName: z.string().trim().min(2).max(160),
  email: emailField,
  password: passwordField,
  phone: z.string().trim().min(7).max(32),
  district: z.string().trim().min(2).max(120),
  address: z.string().trim().min(3).max(240),
  openingHours: z.string().trim().max(120).optional().default(''),
})
const loginSchema = z.object({ email: emailField, password: z.string().min(1).max(72) })
const patientProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(32).optional(),
  area: z.string().trim().max(120).optional(),
  avatarUrl: cloudinaryUrlField.optional(),
}).refine((input) => Object.keys(input).length > 0, 'Update at least one profile field.')
const pharmacyProfileSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(7).max(32).optional(),
  businessName: z.string().trim().min(2).max(160).optional(),
  district: z.string().trim().min(2).max(120).optional(),
  address: z.string().trim().min(3).max(240).optional(),
  openingHours: z.string().trim().max(120).optional(),
  photoUrl: cloudinaryUrlField.optional(),
}).refine((input) => Object.keys(input).length > 0, 'Update at least one profile field.')
const forgotPasswordSchema = z.object({ email: emailField })
const resetPasswordSchema = z.object({ token: z.string().min(32).max(128), password: passwordField })
const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(72), password: passwordField })

const safeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role.toLowerCase(),
  phone: user.phone,
  area: user.area,
  avatarUrl: user.avatarUrl,
  pharmacy: user.pharmacyProfile ? {
    id: user.pharmacyProfile.id,
    name: user.pharmacyProfile.businessName,
    district: user.pharmacyProfile.district,
    address: user.pharmacyProfile.address,
    openingHours: user.pharmacyProfile.openingHours,
    verified: user.pharmacyProfile.isVerified,
    photoUrl: user.pharmacyProfile.photoUrl,
  } : null,
})

async function startSession(user, res) {
  const token = createSessionToken()
  const expiresAt = new Date(Date.now() + config.sessionLifetimeMs)
  await prisma.session.create({ data: { tokenHash: hashSessionToken(token), userId: user.id, expiresAt } })
  res.cookie(config.SESSION_COOKIE_NAME, token, sessionCookieOptions())
}

router.post('/register/patient', authLimiter, asyncHandler(async (req, res) => {
  const input = patientSchema.parse(req.body)
  const passwordHash = await bcrypt.hash(input.password, 12)
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      phone: input.phone,
      area: input.area || null,
      role: 'PATIENT',
    },
    include: { pharmacyProfile: true },
  })
  await startSession(user, res)
  res.status(201).json({ user: safeUser(user) })
}))

router.post('/register/pharmacy', authLimiter, asyncHandler(async (req, res) => {
  const input = pharmacySchema.parse(req.body)
  const passwordHash = await bcrypt.hash(input.password, 12)
  const user = await prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      passwordHash,
      phone: input.phone,
      area: input.district,
      role: 'PHARMACY',
      pharmacyProfile: {
        create: {
          businessName: input.businessName,
          district: input.district,
          address: input.address,
          openingHours: input.openingHours || null,
        },
      },
    },
    include: { pharmacyProfile: true },
  })
  await startSession(user, res)
  res.status(201).json({ user: safeUser(user) })
}))

router.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const input = loginSchema.parse(req.body)
  const user = await prisma.user.findUnique({ where: { email: input.email }, include: { pharmacyProfile: true } })
  const validPassword = user ? await bcrypt.compare(input.password, user.passwordHash) : false
  if (!user || !validPassword || !user.isActive) {
    return res.status(401).json({ error: 'The email or password is incorrect.' })
  }
  await startSession(user, res)
  res.json({ user: safeUser(user) })
}))

router.get('/me', loadSession, requireAuth, (req, res) => {
  res.json({ user: safeUser(req.auth.user) })
})

router.post('/forgot-password', authLimiter, asyncHandler(async (req, res) => {
  const { email } = forgotPasswordSchema.parse(req.body)
  if (!mailerReady && config.NODE_ENV === 'production') {
    return res.status(503).json({ error: 'Password recovery email is not configured.' })
  }
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true, email: true, isActive: true } })
  if (!user || !user.isActive) return res.status(202).json({ message: 'If the account exists, password reset instructions have been sent.' })

  const token = createSessionToken()
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000)
  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } })
  await prisma.passwordResetToken.create({ data: { tokenHash: hashSessionToken(token), userId: user.id, expiresAt } })
  const url = new URL('/reset-password', config.APP_BASE_URL)
  url.searchParams.set('token', token)
  if (mailerReady) {
    try {
      await sendPasswordResetEmail({ to: user.email, resetUrl: url.toString() })
    } catch (error) {
      await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } })
      console.error('Password reset email could not be sent:', error)
      return res.status(503).json({ error: 'Password reset email could not be sent. Try again later.' })
    }
  }
  res.status(202).json({
    message: 'If the account exists, password reset instructions have been sent.',
    ...(config.NODE_ENV === 'development' && !mailerReady ? { debugResetUrl: url.toString() } : {}),
  })
}))

router.post('/reset-password', authLimiter, asyncHandler(async (req, res) => {
  const input = resetPasswordSchema.parse(req.body)
  const tokenHash = hashSessionToken(input.token)
  const resetRecord = await prisma.passwordResetToken.findFirst({ where: { tokenHash, usedAt: null, expiresAt: { gt: new Date() } } })
  if (!resetRecord) return res.status(400).json({ error: 'This reset link is invalid or expired. Request a new one.' })
  const passwordHash = await bcrypt.hash(input.password, 12)
  await prisma.$transaction(async (tx) => {
    const claimed = await tx.passwordResetToken.updateMany({ where: { id: resetRecord.id, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() } })
    if (!claimed.count) {
      const invalid = new Error('This reset link is invalid or expired. Request a new one.')
      invalid.statusCode = 400
      throw invalid
    }
    await tx.user.update({ where: { id: resetRecord.userId }, data: { passwordHash } })
    await tx.session.deleteMany({ where: { userId: resetRecord.userId } })
    await tx.passwordResetToken.deleteMany({ where: { userId: resetRecord.userId, id: { not: resetRecord.id } } })
  })
  res.status(204).end()
}))

router.patch('/password', loadSession, requireAuth, asyncHandler(async (req, res) => {
  const input = changePasswordSchema.parse(req.body)
  const valid = await bcrypt.compare(input.currentPassword, req.auth.user.passwordHash)
  if (!valid) return res.status(401).json({ error: 'Your current password is incorrect.' })
  const passwordHash = await bcrypt.hash(input.password, 12)
  await prisma.user.update({ where: { id: req.auth.user.id }, data: { passwordHash } })
  await prisma.session.deleteMany({ where: { userId: req.auth.user.id, id: { not: req.auth.sessionId } } })
  res.status(204).end()
}))

router.patch('/profile', loadSession, requireAuth, asyncHandler(async (req, res) => {
  const isPharmacy = req.auth.user.role === 'PHARMACY'
  const input = (isPharmacy ? pharmacyProfileSchema : patientProfileSchema).parse(req.body)
  const data = {
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.phone !== undefined ? { phone: input.phone } : {}),
    ...(input.district !== undefined ? { area: input.district } : input.area !== undefined ? { area: input.area } : {}),
    ...(!isPharmacy && input.avatarUrl !== undefined ? { avatarUrl: input.avatarUrl } : {}),
  }
  if (isPharmacy) {
    const pharmacyData = {
      ...(input.businessName !== undefined ? { businessName: input.businessName } : {}),
      ...(input.district !== undefined ? { district: input.district } : {}),
      ...(input.address !== undefined ? { address: input.address } : {}),
      ...(input.openingHours !== undefined ? { openingHours: input.openingHours || null } : {}),
      ...(input.photoUrl !== undefined ? { photoUrl: input.photoUrl } : {}),
    }
    if (Object.keys(pharmacyData).length) data.pharmacyProfile = { update: pharmacyData }
  }
  const user = await prisma.user.update({
    where: { id: req.auth.user.id },
    data,
    include: { pharmacyProfile: true },
  })
  res.json({ user: safeUser(user) })
}))

router.post('/logout', loadSession, asyncHandler(async (req, res) => {
  if (req.auth?.sessionId) await prisma.session.deleteMany({ where: { id: req.auth.sessionId } })
  res.clearCookie(config.SESSION_COOKIE_NAME, clearSessionCookieOptions())
  res.status(204).end()
}))

export default router

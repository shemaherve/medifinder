import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { loadSession, requireAuth, requireRole } from '../middleware/requireAuth.js'
import { serializeReservation, statusFromDisplay, statusToDisplay } from './pharmacy.js'

const router = Router()
const idSchema = z.string().uuid()
const displayStatuses = ['Pending', 'Confirmed', 'Ready for collection', 'Completed', 'Cancelled']
const terminalStatuses = ['COMPLETED', 'CANCELLED']
const activeStatuses = ['PENDING', 'CONFIRMED', 'READY_FOR_COLLECTION']
const paginationSchema = z.object({
  q: z.string().trim().max(120).default(''),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
})
const medicineSchema = z.object({
  name: z.string().trim().min(2).max(160),
  generic: z.string().trim().max(160).optional().default(''),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional().default(''),
  form: z.string().trim().min(2).max(120),
  image: z.string().trim().max(40).optional().default('tablet'),
})
const pharmacyReservationInclude = {
  patient: { select: { id: true, name: true, phone: true } },
  listing: { include: { medicine: true, pharmacy: { select: { id: true, businessName: true, district: true, address: true, isVerified: true } } } },
}

router.use(loadSession, requireAuth, requireRole('ADMIN'))

router.get('/overview', asyncHandler(async (_req, res) => {
  const since = new Date()
  since.setUTCDate(since.getUTCDate() - 29)
  since.setUTCHours(0, 0, 0, 0)
  const [patients, pharmacies, verifiedPharmacies, medicines, listings, reservations, pendingReservations, completedReservations, reservationRows, recentRows] = await Promise.all([
    prisma.user.count({ where: { role: 'PATIENT' } }),
    prisma.pharmacyProfile.count(),
    prisma.pharmacyProfile.count({ where: { isVerified: true } }),
    prisma.medicine.count(),
    prisma.inventoryListing.count({ where: { isActive: true } }),
    prisma.reservation.count(),
    prisma.reservation.count({ where: { status: 'PENDING' } }),
    prisma.reservation.count({ where: { status: 'COMPLETED' } }),
    prisma.reservation.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.reservation.findMany({ include: pharmacyReservationInclude, orderBy: { createdAt: 'desc' }, take: 8 }),
  ])
  const counts = new Map()
  for (const reservation of reservationRows) {
    const day = reservation.createdAt.toISOString().slice(0, 10)
    counts.set(day, (counts.get(day) ?? 0) + 1)
  }
  const activity = Array.from({ length: 30 }, (_, index) => {
    const date = new Date(since)
    date.setUTCDate(since.getUTCDate() + index)
    const key = date.toISOString().slice(0, 10)
    return { date: key, count: counts.get(key) ?? 0 }
  })
  res.json({
    stats: { patients, pharmacies, verifiedPharmacies, medicines, listings, reservations, pendingReservations, completedReservations },
    activity,
    recentReservations: recentRows.map(serializeReservation),
  })
}))

router.get('/patients', asyncHandler(async (req, res) => {
  const query = paginationSchema.parse(req.query)
  const where = {
    role: 'PATIENT',
    ...(query.q ? { OR: [
      { name: { contains: query.q, mode: 'insensitive' } },
      { email: { contains: query.q, mode: 'insensitive' } },
      { phone: { contains: query.q, mode: 'insensitive' } },
    ] } : {}),
  }
  const [total, rows] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, select: { id: true, name: true, email: true, phone: true, area: true, isActive: true, createdAt: true, _count: { select: { reservations: true } } }, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }),
  ])
  res.json({ items: rows.map(({ _count, ...item }) => ({ ...item, reservationCount: _count.reservations })), pagination: { page: query.page, limit: query.limit, total } })
}))

router.patch('/patients/:userId/status', asyncHandler(async (req, res) => {
  const userId = idSchema.parse(req.params.userId)
  const input = z.object({ isActive: z.boolean() }).parse(req.body)
  const user = await prisma.user.findFirst({ where: { id: userId, role: 'PATIENT' } })
  if (!user) return res.status(404).json({ error: 'Patient account not found.' })
  const updated = await prisma.user.update({ where: { id: userId }, data: { isActive: input.isActive }, select: { id: true, name: true, email: true, phone: true, area: true, isActive: true, createdAt: true } })
  if (!input.isActive) await prisma.session.deleteMany({ where: { userId } })
  res.json({ item: updated })
}))

router.get('/pharmacies', asyncHandler(async (req, res) => {
  const query = paginationSchema.extend({ verified: z.enum(['true', 'false']).optional() }).parse(req.query)
  const where = {
    ...(query.verified !== undefined ? { isVerified: query.verified === 'true' } : {}),
    ...(query.q ? { OR: [
      { businessName: { contains: query.q, mode: 'insensitive' } },
      { district: { contains: query.q, mode: 'insensitive' } },
      { address: { contains: query.q, mode: 'insensitive' } },
      { user: { email: { contains: query.q, mode: 'insensitive' } } },
    ] } : {}),
  }
  const [total, rows] = await Promise.all([
    prisma.pharmacyProfile.count({ where }),
    prisma.pharmacyProfile.findMany({ where, include: { user: { select: { id: true, name: true, email: true, phone: true, isActive: true } }, inventory: { where: { isActive: true }, select: { id: true, quantity: true } } }, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }),
  ])
  res.json({
    items: rows.map(({ user, inventory, ...item }) => ({ ...item, owner: user, listingCount: inventory.length, availableQuantity: inventory.reduce((totalQuantity, listing) => totalQuantity + listing.quantity, 0) })),
    pagination: { page: query.page, limit: query.limit, total },
  })
}))

router.patch('/pharmacies/:pharmacyId/verification', asyncHandler(async (req, res) => {
  const pharmacyId = idSchema.parse(req.params.pharmacyId)
  const input = z.object({ isVerified: z.boolean() }).parse(req.body)
  const updated = await prisma.pharmacyProfile.updateMany({ where: { id: pharmacyId }, data: { isVerified: input.isVerified } })
  if (!updated.count) return res.status(404).json({ error: 'Pharmacy not found.' })
  const item = await prisma.pharmacyProfile.findUnique({ where: { id: pharmacyId }, include: { user: { select: { id: true, name: true, email: true, phone: true } } } })
  res.json({ item })
}))

router.get('/medicines', asyncHandler(async (req, res) => {
  const query = paginationSchema.parse(req.query)
  const where = query.q ? { OR: [
    { name: { contains: query.q, mode: 'insensitive' } },
    { generic: { contains: query.q, mode: 'insensitive' } },
    { category: { contains: query.q, mode: 'insensitive' } },
  ] } : {}
  const [total, rows] = await Promise.all([
    prisma.medicine.count({ where }),
    prisma.medicine.findMany({ where, include: { listings: { where: { isActive: true }, select: { id: true, price: true, quantity: true, pharmacy: { select: { id: true, businessName: true } } } } }, orderBy: { name: 'asc' }, skip: (query.page - 1) * query.limit, take: query.limit }),
  ])
  res.json({
    items: rows.map(({ listings, ...medicine }) => ({
      ...medicine,
      listingCount: listings.length,
      totalQuantity: listings.reduce((sum, listing) => sum + listing.quantity, 0),
      lowestPrice: listings.length ? Math.min(...listings.map((listing) => listing.price)) : null,
      listings,
    })),
    pagination: { page: query.page, limit: query.limit, total },
  })
}))

router.post('/medicines', asyncHandler(async (req, res) => {
  const input = medicineSchema.parse(req.body)
  const item = await prisma.medicine.create({ data: { ...input, generic: input.generic || null } })
  res.status(201).json({ item })
}))

router.patch('/medicines/:medicineId', asyncHandler(async (req, res) => {
  const medicineId = idSchema.parse(req.params.medicineId)
  const input = medicineSchema.partial().refine((value) => Object.keys(value).length > 0, 'Update at least one medicine field.').parse(req.body)
  const item = await prisma.medicine.update({ where: { id: medicineId }, data: { ...input, ...(input.generic !== undefined ? { generic: input.generic || null } : {}) } })
  res.json({ item })
}))

router.delete('/medicines/:medicineId', asyncHandler(async (req, res) => {
  const medicineId = idSchema.parse(req.params.medicineId)
  const listings = await prisma.inventoryListing.count({ where: { medicineId } })
  if (listings) return res.status(409).json({ error: 'This medicine is linked to pharmacy inventory and cannot be deleted.' })
  const result = await prisma.medicine.deleteMany({ where: { id: medicineId } })
  if (!result.count) return res.status(404).json({ error: 'Medicine not found.' })
  res.status(204).end()
}))

router.get('/reservations', asyncHandler(async (req, res) => {
  const query = paginationSchema.extend({ status: z.enum(displayStatuses).optional() }).parse(req.query)
  const where = {
    ...(query.status ? { status: statusFromDisplay[query.status] } : {}),
    ...(query.q ? { OR: [
      { patient: { name: { contains: query.q, mode: 'insensitive' } } },
      { patient: { email: { contains: query.q, mode: 'insensitive' } } },
      { listing: { medicine: { name: { contains: query.q, mode: 'insensitive' } } } },
      { listing: { pharmacy: { businessName: { contains: query.q, mode: 'insensitive' } } } },
    ] } : {}),
  }
  const [total, rows] = await Promise.all([
    prisma.reservation.count({ where }),
    prisma.reservation.findMany({ where, include: pharmacyReservationInclude, orderBy: { createdAt: 'desc' }, skip: (query.page - 1) * query.limit, take: query.limit }),
  ])
  res.json({ items: rows.map(serializeReservation), pagination: { page: query.page, limit: query.limit, total } })
}))

router.patch('/reservations/:reservationId/status', asyncHandler(async (req, res) => {
  const reservationId = idSchema.parse(req.params.reservationId)
  const input = z.object({ status: z.enum(displayStatuses) }).parse(req.body)
  const existing = await prisma.reservation.findUnique({ where: { id: reservationId } })
  if (!existing) return res.status(404).json({ error: 'Reservation not found.' })
  const nextStatus = statusFromDisplay[input.status]
  const transitions = {
    PENDING: ['CONFIRMED', 'CANCELLED'],
    CONFIRMED: ['READY_FOR_COLLECTION', 'CANCELLED'],
    READY_FOR_COLLECTION: ['COMPLETED', 'CANCELLED'],
    COMPLETED: [],
    CANCELLED: [],
  }
  if (!transitions[existing.status].includes(nextStatus)) return res.status(409).json({ error: `A reservation cannot move from ${statusToDisplay[existing.status]} to ${input.status}.` })
  const item = await prisma.$transaction(async (tx) => {
    const changed = await tx.reservation.updateMany({ where: { id: reservationId, status: existing.status }, data: { status: nextStatus } })
    if (!changed.count) {
      const conflict = new Error('This reservation was updated by someone else. Refresh and try again.')
      conflict.statusCode = 409
      throw conflict
    }
    if (nextStatus === 'CANCELLED') await tx.inventoryListing.update({ where: { id: existing.listingId }, data: { quantity: { increment: existing.quantity } } })
    return tx.reservation.findUnique({ where: { id: reservationId }, include: pharmacyReservationInclude })
  }, { maxWait: 10_000, timeout: 30_000 })
  res.json({ item: serializeReservation(item) })
}))

router.get('/reports', asyncHandler(async (req, res) => {
  const { days } = z.object({ days: z.coerce.number().int().min(7).max(365).default(30) }).parse(req.query)
  const since = new Date()
  since.setUTCDate(since.getUTCDate() - (days - 1))
  since.setUTCHours(0, 0, 0, 0)
  const [rows, totals] = await Promise.all([
    prisma.reservation.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true, status: true, listing: { select: { medicine: { select: { category: true } } } } } }),
    prisma.reservation.groupBy({ by: ['status'], _count: { _all: true } }),
  ])
  const daily = new Map()
  const categories = new Map()
  for (const row of rows) {
    const key = row.createdAt.toISOString().slice(0, 10)
    daily.set(key, (daily.get(key) ?? 0) + 1)
    const category = row.listing.medicine.category
    categories.set(category, (categories.get(category) ?? 0) + 1)
  }
  const activity = Array.from({ length: days }, (_, index) => {
    const date = new Date(since)
    date.setUTCDate(since.getUTCDate() + index)
    const key = date.toISOString().slice(0, 10)
    return { date: key, count: daily.get(key) ?? 0 }
  })
  res.json({
    period: { days, from: since.toISOString(), to: new Date().toISOString() },
    totalReservations: totals.reduce((sum, row) => sum + row._count._all, 0),
    statusCounts: Object.fromEntries(totals.map((row) => [statusToDisplay[row.status], row._count._all])),
    activity,
    categories: [...categories.entries()].map(([category, count]) => ({ category, count })).sort((a, b) => b.count - a.count),
  })
}))

export default router

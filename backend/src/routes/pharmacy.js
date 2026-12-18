import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { loadSession, requireAuth, requireRole } from '../middleware/requireAuth.js'

const router = Router()
const displayStatuses = ['Pending', 'Confirmed', 'Ready for collection', 'Completed', 'Cancelled']
const statusFromDisplay = {
  Pending: 'PENDING',
  Confirmed: 'CONFIRMED',
  'Ready for collection': 'READY_FOR_COLLECTION',
  Completed: 'COMPLETED',
  Cancelled: 'CANCELLED',
}
const statusToDisplay = Object.fromEntries(Object.entries(statusFromDisplay).map(([display, value]) => [value, display]))
const terminalStatuses = ['COMPLETED', 'CANCELLED']
const liveStatuses = ['PENDING', 'CONFIRMED', 'READY_FOR_COLLECTION']

const idSchema = z.string().uuid()
const listingSchema = z.object({
  name: z.string().trim().min(2).max(160),
  generic: z.string().trim().max(160).optional().default(''),
  category: z.string().trim().min(2).max(80),
  description: z.string().trim().max(500).optional().default(''),
  form: z.string().trim().min(2).max(120),
  image: z.string().trim().max(40).optional().default('tablet'),
  price: z.coerce.number().int().positive().max(100_000_000),
  quantity: z.coerce.number().int().nonnegative().max(1_000_000),
})
const listingPatchSchema = z.object({
  price: z.coerce.number().int().positive().max(100_000_000).optional(),
  quantity: z.coerce.number().int().nonnegative().max(1_000_000).optional(),
}).refine((input) => Object.keys(input).length > 0, 'Update at least one inventory field.')

const serializeListing = (listing) => ({
  id: listing.id,
  price: listing.price,
  quantity: listing.quantity,
  isActive: listing.isActive,
  createdAt: listing.createdAt,
  updatedAt: listing.updatedAt,
  medicine: {
    id: listing.medicine.id,
    name: listing.medicine.name,
    generic: listing.medicine.generic,
    category: listing.medicine.category,
    description: listing.medicine.description,
    form: listing.medicine.form,
    image: listing.medicine.image,
  },
})

const reservationInclude = {
  patient: { select: { id: true, name: true, phone: true } },
  listing: {
    include: {
      medicine: true,
      pharmacy: { select: { id: true, businessName: true, district: true, address: true, isVerified: true } },
    },
  },
}

const serializeReservation = (reservation) => ({
  id: reservation.id,
  reference: `MF-${reservation.id.slice(0, 8).toUpperCase()}`,
  patient: {
    id: reservation.patient.id,
    name: reservation.patient.name,
    phone: reservation.patient.phone,
  },
  medicine: {
    id: reservation.listing.medicine.id,
    name: reservation.listing.medicine.name,
    category: reservation.listing.medicine.category,
    form: reservation.listing.medicine.form,
    image: reservation.listing.medicine.image,
  },
  pharmacy: {
    id: reservation.listing.pharmacy.id,
    name: reservation.listing.pharmacy.businessName,
    area: `${reservation.listing.pharmacy.address}, ${reservation.listing.pharmacy.district}`,
  },
  quantity: reservation.quantity,
  price: reservation.unitPrice,
  total: reservation.unitPrice * reservation.quantity,
  status: statusToDisplay[reservation.status],
  createdAt: reservation.createdAt,
})

function getProfileId(req, res) {
  const profileId = req.auth.user.pharmacyProfile?.id
  if (!profileId) {
    res.status(403).json({ error: 'A pharmacy profile is required for this workspace.' })
    return null
  }
  return profileId
}

router.use(loadSession, requireAuth, requireRole('PHARMACY'))

router.get('/profile', asyncHandler(async (req, res) => {
  const profileId = getProfileId(req, res)
  if (!profileId) return
  const profile = await prisma.pharmacyProfile.findUnique({ where: { id: profileId }, include: { user: { select: { id: true, name: true, email: true, phone: true, isActive: true } } } })
  res.json({ item: profile })
}))

router.get('/settings', asyncHandler(async (req, res) => {
  const profileId = getProfileId(req, res)
  if (!profileId) return
  const settings = await prisma.pharmacyProfile.findUnique({ where: { id: profileId }, select: { notifyReservationEmail: true, notifyReservationSms: true, notifyLowStock: true } })
  res.json({ settings })
}))

router.patch('/settings', asyncHandler(async (req, res) => {
  const profileId = getProfileId(req, res)
  if (!profileId) return
  const input = z.object({
    notifyReservationEmail: z.boolean().optional(),
    notifyReservationSms: z.boolean().optional(),
    notifyLowStock: z.boolean().optional(),
  }).refine((value) => Object.keys(value).length > 0, 'Update at least one setting.').parse(req.body)
  const settings = await prisma.pharmacyProfile.update({ where: { id: profileId }, data: input, select: { notifyReservationEmail: true, notifyReservationSms: true, notifyLowStock: true, updatedAt: true } })
  res.json({ settings })
}))

router.get('/overview', asyncHandler(async (req, res) => {
  const pharmacyProfileId = getProfileId(req, res)
  if (!pharmacyProfileId) return
  const since = new Date()
  since.setUTCDate(since.getUTCDate() - 6)
  since.setUTCHours(0, 0, 0, 0)

  const [totalListings, availableListings, lowStockListings, outOfStockListings, pendingCount, confirmedCount, readyCount, completedCount, totalReservations, recentRows, inventoryRows, weekRows] = await Promise.all([
    prisma.inventoryListing.count({ where: { pharmacyProfileId, isActive: true } }),
    prisma.inventoryListing.count({ where: { pharmacyProfileId, isActive: true, quantity: { gt: 0 } } }),
    prisma.inventoryListing.count({ where: { pharmacyProfileId, isActive: true, quantity: { gt: 0, lte: 10 } } }),
    prisma.inventoryListing.count({ where: { pharmacyProfileId, isActive: true, quantity: 0 } }),
    prisma.reservation.count({ where: { listing: { pharmacyProfileId }, status: 'PENDING' } }),
    prisma.reservation.count({ where: { listing: { pharmacyProfileId }, status: 'CONFIRMED' } }),
    prisma.reservation.count({ where: { listing: { pharmacyProfileId }, status: 'READY_FOR_COLLECTION' } }),
    prisma.reservation.count({ where: { listing: { pharmacyProfileId }, status: 'COMPLETED' } }),
    prisma.reservation.count({ where: { listing: { pharmacyProfileId } } }),
    prisma.reservation.findMany({ where: { listing: { pharmacyProfileId } }, include: reservationInclude, orderBy: { createdAt: 'desc' }, take: 4 }),
    prisma.inventoryListing.findMany({ where: { pharmacyProfileId, isActive: true }, include: { medicine: true }, orderBy: [{ quantity: 'asc' }, { updatedAt: 'desc' }], take: 5 }),
    prisma.reservation.findMany({ where: { listing: { pharmacyProfileId }, createdAt: { gte: since } }, select: { createdAt: true } }),
  ])

  const countsByDay = new Map()
  for (const item of weekRows) {
    const key = item.createdAt.toISOString().slice(0, 10)
    countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1)
  }
  const weeklyActivity = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(since)
    date.setUTCDate(since.getUTCDate() + index)
    const key = date.toISOString().slice(0, 10)
    return { date: key, label: new Intl.DateTimeFormat('en-RW', { weekday: 'short', timeZone: 'Africa/Kigali' }).format(date), count: countsByDay.get(key) ?? 0 }
  })

  res.json({
    stats: {
      totalListings,
      availableListings,
      lowStockListings,
      outOfStockListings,
      pendingReservations: pendingCount,
      confirmedReservations: confirmedCount,
      readyReservations: readyCount,
      completedReservations: completedCount,
      totalReservations,
    },
    recentReservations: recentRows.map(serializeReservation),
    inventorySnapshot: inventoryRows.map(serializeListing),
    weeklyActivity,
  })
}))

router.get('/inventory', asyncHandler(async (req, res) => {
  const pharmacyProfileId = getProfileId(req, res)
  if (!pharmacyProfileId) return
  const query = z.object({ search: z.string().trim().max(120).default(''), includeArchived: z.enum(['true', 'false']).default('false') }).parse(req.query)
  const listings = await prisma.inventoryListing.findMany({
    where: {
      pharmacyProfileId,
      ...(query.includeArchived === 'true' ? {} : { isActive: true }),
      ...(query.search ? { medicine: { OR: [
        { name: { contains: query.search, mode: 'insensitive' } },
        { generic: { contains: query.search, mode: 'insensitive' } },
        { category: { contains: query.search, mode: 'insensitive' } },
      ] } } : {}),
    },
    include: { medicine: true },
    orderBy: [{ isActive: 'desc' }, { medicine: { name: 'asc' } }],
  })
  res.json({ items: listings.map(serializeListing) })
}))

router.post('/inventory', asyncHandler(async (req, res) => {
  const pharmacyProfileId = getProfileId(req, res)
  if (!pharmacyProfileId) return
  const input = listingSchema.parse(req.body)
  const listing = await prisma.$transaction(async (tx) => {
    let medicine = await tx.medicine.findFirst({
      where: { name: { equals: input.name, mode: 'insensitive' }, form: { equals: input.form, mode: 'insensitive' } },
    })
    if (!medicine) {
      medicine = await tx.medicine.create({
        data: {
          name: input.name,
          generic: input.generic || null,
          category: input.category,
          description: input.description,
          form: input.form,
          image: input.image,
        },
      })
    }
    return tx.inventoryListing.upsert({
      where: { pharmacyProfileId_medicineId: { pharmacyProfileId, medicineId: medicine.id } },
      create: { pharmacyProfileId, medicineId: medicine.id, price: input.price, quantity: input.quantity },
      update: { price: input.price, quantity: input.quantity, isActive: true },
      include: { medicine: true },
    })
  }, { maxWait: 10_000, timeout: 30_000 })
  res.status(201).json({ item: serializeListing(listing) })
}))

router.patch('/inventory/:listingId', asyncHandler(async (req, res) => {
  const pharmacyProfileId = getProfileId(req, res)
  if (!pharmacyProfileId) return
  const listingId = idSchema.parse(req.params.listingId)
  const input = listingPatchSchema.parse(req.body)
  const existing = await prisma.inventoryListing.findFirst({ where: { id: listingId, pharmacyProfileId, isActive: true } })
  if (!existing) return res.status(404).json({ error: 'Inventory listing not found.' })
  const item = await prisma.inventoryListing.update({ where: { id: listingId }, data: input, include: { medicine: true } })
  res.json({ item: serializeListing(item) })
}))

router.delete('/inventory/:listingId', asyncHandler(async (req, res) => {
  const pharmacyProfileId = getProfileId(req, res)
  if (!pharmacyProfileId) return
  const listingId = idSchema.parse(req.params.listingId)
  const listing = await prisma.inventoryListing.findFirst({ where: { id: listingId, pharmacyProfileId, isActive: true } })
  if (!listing) return res.status(404).json({ error: 'Inventory listing not found.' })
  const reservationCount = await prisma.reservation.count({ where: { listingId, status: { in: liveStatuses } } })
  if (reservationCount) return res.status(409).json({ error: 'This medicine has active reservations. Resolve them before removing the listing.' })
  await prisma.inventoryListing.update({ where: { id: listingId }, data: { isActive: false } })
  res.status(204).end()
}))

router.get('/reservations', asyncHandler(async (req, res) => {
  const pharmacyProfileId = getProfileId(req, res)
  if (!pharmacyProfileId) return
  const query = z.object({
    history: z.enum(['true', 'false']).default('false'),
    status: z.enum(displayStatuses).optional(),
    search: z.string().trim().max(120).default(''),
  }).parse(req.query)
  const where = {
    listing: { pharmacyProfileId },
    ...(query.status ? {
      status: statusFromDisplay[query.status],
      AND: [{ status: query.history === 'true' ? { in: terminalStatuses } : { notIn: terminalStatuses } }],
    } : { status: query.history === 'true' ? { in: terminalStatuses } : { notIn: terminalStatuses } }),
    ...(query.search ? { OR: [
      { patient: { name: { contains: query.search, mode: 'insensitive' } } },
      { listing: { medicine: { name: { contains: query.search, mode: 'insensitive' } } } },
    ] } : {}),
  }
  const rows = await prisma.reservation.findMany({ where, include: reservationInclude, orderBy: { createdAt: 'desc' } })
  res.json({ items: rows.map(serializeReservation) })
}))

router.patch('/reservations/:reservationId/status', asyncHandler(async (req, res) => {
  const pharmacyProfileId = getProfileId(req, res)
  if (!pharmacyProfileId) return
  const reservationId = idSchema.parse(req.params.reservationId)
  const input = z.object({ status: z.enum(displayStatuses) }).parse(req.body)
  const reservation = await prisma.reservation.findFirst({
    where: { id: reservationId, listing: { pharmacyProfileId } },
    include: { listing: true },
  })
  if (!reservation) return res.status(404).json({ error: 'Reservation not found.' })
  const nextStatus = statusFromDisplay[input.status]
  const allowed = {
    PENDING: ['CONFIRMED', 'CANCELLED'],
    CONFIRMED: ['READY_FOR_COLLECTION', 'CANCELLED'],
    READY_FOR_COLLECTION: ['COMPLETED', 'CANCELLED'],
    COMPLETED: [],
    CANCELLED: [],
  }
  if (!allowed[reservation.status].includes(nextStatus)) {
    return res.status(409).json({ error: `A reservation cannot move from ${statusToDisplay[reservation.status]} to ${input.status}.` })
  }

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.reservation.updateMany({ where: { id: reservationId, status: reservation.status }, data: { status: nextStatus } })
    if (!result.count) {
      const conflict = new Error('This reservation was updated by someone else. Refresh and try again.')
      conflict.statusCode = 409
      throw conflict
    }
    if (nextStatus === 'CANCELLED') {
      await tx.inventoryListing.update({ where: { id: reservation.listingId }, data: { quantity: { increment: reservation.quantity } } })
    }
    return tx.reservation.findUnique({ where: { id: reservationId }, include: reservationInclude })
  }, { maxWait: 10_000, timeout: 30_000 })
  res.json({ item: serializeReservation(updated) })
}))

export { serializeReservation, statusFromDisplay, statusToDisplay }
export default router

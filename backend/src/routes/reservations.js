import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { asyncHandler } from '../utils/asyncHandler.js'
import { loadSession, requireAuth, requireRole } from '../middleware/requireAuth.js'
import { serializeReservation } from './pharmacy.js'

const router = Router()
const reservationInclude = {
  patient: { select: { id: true, name: true, phone: true } },
  listing: { include: { medicine: true, pharmacy: { select: { id: true, businessName: true, district: true, address: true, isVerified: true } } } },
}
const createSchema = z.object({ listingId: z.string().uuid(), quantity: z.coerce.number().int().positive().max(999) })

router.use(loadSession, requireAuth, requireRole('PATIENT'))

router.get('/mine', asyncHandler(async (req, res) => {
  const items = await prisma.reservation.findMany({
    where: { patientId: req.auth.user.id },
    include: reservationInclude,
    orderBy: { createdAt: 'desc' },
  })
  res.json({ items: items.map(serializeReservation) })
}))

router.post('/', asyncHandler(async (req, res) => {
  const input = createSchema.parse(req.body)
  const item = await prisma.$transaction(async (tx) => {
    const listing = await tx.inventoryListing.findFirst({ where: { id: input.listingId, isActive: true } })
    if (!listing || listing.quantity < input.quantity) {
      const unavailable = new Error('That quantity is no longer available.')
      unavailable.statusCode = 409
      throw unavailable
    }
    const reserved = await tx.inventoryListing.updateMany({
      where: { id: listing.id, isActive: true, quantity: { gte: input.quantity } },
      data: { quantity: { decrement: input.quantity } },
    })
    if (!reserved.count) {
      const unavailable = new Error('That quantity is no longer available.')
      unavailable.statusCode = 409
      throw unavailable
    }
    const reservation = await tx.reservation.create({
      data: { patientId: req.auth.user.id, listingId: listing.id, quantity: input.quantity, unitPrice: listing.price },
    })
    return tx.reservation.findUnique({ where: { id: reservation.id }, include: reservationInclude })
  }, { maxWait: 10_000, timeout: 30_000 })
  res.status(201).json({ item: serializeReservation(item) })
}))

router.post('/:reservationId/cancel', asyncHandler(async (req, res) => {
  const reservationId = z.string().uuid().parse(req.params.reservationId)
  const item = await prisma.$transaction(async (tx) => {
    const reservation = await tx.reservation.findFirst({ where: { id: reservationId, patientId: req.auth.user.id } })
    if (!reservation) return null
    if (reservation.status !== 'PENDING') {
      const conflict = new Error('Only pending reservations can be cancelled from your account.')
      conflict.statusCode = 409
      throw conflict
    }
    const updated = await tx.reservation.updateMany({ where: { id: reservation.id, status: 'PENDING' }, data: { status: 'CANCELLED' } })
    if (!updated.count) {
      const conflict = new Error('This reservation was updated by someone else. Refresh and try again.')
      conflict.statusCode = 409
      throw conflict
    }
    await tx.inventoryListing.update({ where: { id: reservation.listingId }, data: { quantity: { increment: reservation.quantity } } })
    return tx.reservation.findUnique({ where: { id: reservation.id }, include: reservationInclude })
  }, { maxWait: 10_000, timeout: 30_000 })
  if (!item) return res.status(404).json({ error: 'Reservation not found.' })
  res.json({ item: serializeReservation(item) })
}))

export default router

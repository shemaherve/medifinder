import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()

const serializePharmacy = (pharmacy) => ({
  id: pharmacy.id,
  name: pharmacy.businessName,
  area: `${pharmacy.address}, ${pharmacy.district}`,
  address: pharmacy.address,
  district: pharmacy.district,
  phone: pharmacy.user.phone,
  openingHours: pharmacy.openingHours,
  photoUrl: pharmacy.photoUrl,
  distance: null,
  color: 'mint',
  initials: pharmacy.businessName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase(),
  verified: pharmacy.isVerified,
})

router.get('/pharmacies', asyncHandler(async (req, res) => {
  const query = z.object({ q: z.string().trim().max(120).default('') }).parse(req.query)
  const pharmacies = await prisma.pharmacyProfile.findMany({
    where: {
      inventory: { some: { isActive: true, quantity: { gt: 0 } } },
      ...(query.q ? { OR: [
        { businessName: { contains: query.q, mode: 'insensitive' } },
        { district: { contains: query.q, mode: 'insensitive' } },
        { address: { contains: query.q, mode: 'insensitive' } },
      ] } : {}),
    },
    include: { user: { select: { phone: true } } },
    orderBy: { businessName: 'asc' },
  })
  res.json({ items: pharmacies.map(serializePharmacy) })
}))

router.get('/pharmacies/:pharmacyId', asyncHandler(async (req, res) => {
  const pharmacyId = z.string().uuid().parse(req.params.pharmacyId)
  const pharmacy = await prisma.pharmacyProfile.findFirst({
    where: { id: pharmacyId, inventory: { some: { isActive: true, quantity: { gt: 0 } } } },
    include: {
      user: { select: { phone: true } },
      inventory: { where: { isActive: true, quantity: { gt: 0 } }, include: { medicine: true }, orderBy: { medicine: { name: 'asc' } } },
    },
  })
  if (!pharmacy) return res.status(404).json({ error: 'Pharmacy not found.' })
  res.json({
    item: {
      ...serializePharmacy(pharmacy),
      medicines: pharmacy.inventory.map((listing) => ({
        listingId: listing.id,
        price: listing.price,
        quantity: listing.quantity,
        medicine: { id: listing.medicine.id, name: listing.medicine.name, generic: listing.medicine.generic, category: listing.medicine.category, description: listing.medicine.description, form: listing.medicine.form, image: listing.medicine.image },
      })),
    },
  })
}))

router.get('/medicines', asyncHandler(async (req, res) => {
  const query = z.object({ q: z.string().trim().max(120).default('') }).parse(req.query)
  const medicines = await prisma.medicine.findMany({
    where: {
      listings: { some: { isActive: true, quantity: { gt: 0 } } },
      ...(query.q ? { OR: [
        { name: { contains: query.q, mode: 'insensitive' } },
        { generic: { contains: query.q, mode: 'insensitive' } },
        { category: { contains: query.q, mode: 'insensitive' } },
      ] } : {}),
    },
    include: {
      listings: {
        where: { isActive: true, quantity: { gt: 0 } },
        include: { pharmacy: { include: { user: { select: { phone: true } } } } },
        orderBy: { price: 'asc' },
      },
    },
    orderBy: { name: 'asc' },
  })

  const pharmaciesById = new Map()
  const items = medicines.map((medicine) => ({
    id: medicine.id,
    name: medicine.name,
    generic: medicine.generic ?? medicine.name,
    category: medicine.category,
    description: medicine.description,
    form: medicine.form,
    image: medicine.image,
    offers: medicine.listings.map((listing) => {
      const pharmacy = serializePharmacy(listing.pharmacy)
      pharmaciesById.set(pharmacy.id, pharmacy)
      return { listingId: listing.id, pharmacyId: listing.pharmacy.id, price: listing.price, quantity: listing.quantity, pharmacy }
    }),
  }))

  res.json({ items, pharmacies: [...pharmaciesById.values()] })
}))

export default router

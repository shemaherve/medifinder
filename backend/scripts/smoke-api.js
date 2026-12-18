import 'dotenv/config'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { deflateSync } from 'node:zlib'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'
import { cloudinary, cloudinaryReady } from '../src/config/cloudinary.js'

const prisma = new PrismaClient()
const apiBase = process.env.API_BASE_URL || 'http://127.0.0.1:4000/api'
const runId = randomUUID().slice(0, 8)
const emailPrefix = `api-check-${runId}`
const password = `Smoke-${randomUUID()}-Aa1!`
const createdEmails = [`${emailPrefix}-patient@example.invalid`, `${emailPrefix}-pharmacy@example.invalid`, `${emailPrefix}-admin@example.invalid`]
const userIds = []
const listingIds = []
const medicineIds = []
const uploadedImageIds = []
const result = (label) => console.info(`PASS ${label}`)

function validateOpenApiDocument(document) {
  const methods = new Set(['get', 'post', 'put', 'patch', 'delete', 'options', 'head'])
  const requiredPaths = [
    '/health', '/docs', '/docs/openapi.json',
    '/auth/register/patient', '/auth/register/pharmacy', '/auth/login', '/auth/me', '/auth/forgot-password', '/auth/reset-password', '/auth/password', '/auth/profile', '/auth/logout',
    '/catalog/medicines', '/catalog/pharmacies', '/catalog/pharmacies/{pharmacyId}',
    '/reservations/mine', '/reservations', '/reservations/{reservationId}/cancel',
    '/pharmacy/profile', '/pharmacy/settings', '/pharmacy/overview', '/pharmacy/inventory', '/pharmacy/inventory/{listingId}', '/pharmacy/reservations', '/pharmacy/reservations/{reservationId}/status',
    '/admin/overview', '/admin/patients', '/admin/patients/{userId}/status', '/admin/pharmacies', '/admin/pharmacies/{pharmacyId}/verification', '/admin/medicines', '/admin/medicines/{medicineId}', '/admin/reservations', '/admin/reservations/{reservationId}/status', '/admin/reports',
    '/uploads/images',
  ]
  for (const path of requiredPaths) assert.ok(document.paths[path], `OpenAPI is missing project API path ${path}`)
  const visit = (value) => {
    if (Array.isArray(value)) return value.forEach(visit)
    if (!value || typeof value !== 'object') return
    if (typeof value.$ref === 'string' && value.$ref.startsWith('#/components/schemas/')) {
      const name = value.$ref.slice('#/components/schemas/'.length)
      assert.ok(document.components.schemas[name], `OpenAPI schema reference is missing: ${name}`)
    }
    for (const child of Object.values(value)) visit(child)
  }
  visit(document)
  for (const [path, pathItem] of Object.entries(document.paths)) {
    for (const [method, operation] of Object.entries(pathItem)) {
      if (!methods.has(method)) continue
      assert.ok(operation.summary, `OpenAPI operation ${method.toUpperCase()} ${path} needs a summary`)
      assert.ok(operation.responses && Object.keys(operation.responses).length, `OpenAPI operation ${method.toUpperCase()} ${path} needs responses`)
    }
  }
}

function tinyPng() {
  const checksum = (value) => {
    let crc = 0xffffffff
    for (const byte of value) {
      crc ^= byte
      for (let bit = 0; bit < 8; bit += 1) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
    }
    return (crc ^ 0xffffffff) >>> 0
  }
  const chunk = (type, data) => {
    const typeBytes = Buffer.from(type)
    const length = Buffer.alloc(4)
    length.writeUInt32BE(data.length)
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(checksum(Buffer.concat([typeBytes, data])))
    return Buffer.concat([length, typeBytes, data, crc])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(1, 0)
  header.writeUInt32BE(1, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.from([0, 40, 110, 180, 255]))),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

async function call(method, path, { cookie, body, status, form } = {}) {
  const headers = { ...(cookie ? { Cookie: cookie } : {}) }
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const response = await fetch(`${apiBase}${path}`, {
    method,
    headers,
    ...(form ? { body: form } : body !== undefined ? { body: JSON.stringify(body) } : {}),
  })
  const contentType = response.headers.get('content-type') || ''
  const payload = response.status === 204 ? null : contentType.includes('text/html') ? await response.text() : await response.json().catch(() => null)
  if (status !== undefined) assert.equal(response.status, status, `${method} ${path} returned ${response.status}: ${payload?.error || ''}`)
  return { response, payload, cookie: response.headers.getSetCookie?.()[0]?.split(';')[0] || response.headers.get('set-cookie')?.split(';')[0] }
}

async function expect(method, path, options = {}) {
  const result = await call(method, path, options)
  assert.ok(result.response.ok || result.response.status === 204, `${method} ${path} returned ${result.response.status}: ${result.payload?.error || ''}`)
  return result
}

try {
  const home = await fetch(new URL('/', apiBase))
  assert.equal(home.status, 200)
  assert.equal(await home.text(), 'Backend is running ok!!!')
  const health = await expect('GET', '/health')
  assert.equal(health.payload.status, 'ok')
  const docs = await expect('GET', '/docs')
  assert.match(docs.payload, /swagger|openapi/i)
  for (const file of ['swagger-ui-bundle.js', 'swagger-ui-standalone-preset.js', 'swagger-ui-init.js', 'swagger-ui.css']) {
    const asset = await fetch(new URL(file, docs.response.url))
    assert.equal(asset.status, 200, file)
    const mime = file.endsWith('.css') ? /^text\/css\b/ : /^(text|application)\/javascript\b/
    assert.match(asset.headers.get('content-type') || '', mime, file)
    assert.doesNotMatch(await asset.text(), /^\s*</, file)
  }
  const spec = await expect('GET', '/docs/openapi.json')
  for (const path of ['/auth/login', '/catalog/medicines', '/pharmacy/inventory', '/reservations', '/admin/reports', '/uploads/images']) assert.ok(spec.payload.paths[path], `OpenAPI is missing ${path}`)
  validateOpenApiDocument(spec.payload)
  result('health check and Swagger UI/spec')

  const patientRegistration = await expect('POST', '/auth/register/patient', {
    status: 201,
    body: { name: 'API Verification Patient', email: createdEmails[0], password, phone: '+250788000001', area: 'Verification area' },
  })
  const patientCookie = patientRegistration.cookie
  const patientId = patientRegistration.payload.user.id
  userIds.push(patientId)
  assert.equal(patientRegistration.payload.user.role, 'patient')
  await expect('GET', '/auth/me', { cookie: patientCookie, status: 200 })
  await expect('PATCH', '/auth/profile', { cookie: patientCookie, status: 200, body: { name: 'Updated Verification Patient', area: 'Kigali' } })
  await call('GET', '/pharmacy/overview', { cookie: patientCookie, status: 403 })
  await call('POST', '/auth/reset-password', { status: 400, body: { token: 'invalid-reset-token-00000000000000000000', password } })
  if (cloudinaryReady) {
    const patientForm = new FormData()
    patientForm.append('image', new Blob([tinyPng()], { type: 'image/png' }), 'api-check.png')
    patientForm.append('purpose', 'avatar')
    const patientImage = await expect('POST', '/uploads/images', { cookie: patientCookie, status: 201, form: patientForm })
    uploadedImageIds.push(patientImage.payload.publicId)
    await expect('PATCH', '/auth/profile', { cookie: patientCookie, status: 200, body: { avatarUrl: patientImage.payload.url } })
  }
  result('patient registration, session, profile, role guard, validation')

  const pharmacyRegistration = await expect('POST', '/auth/register/pharmacy', {
    status: 201,
    body: { name: 'API Verification Owner', businessName: `API Check Pharmacy ${runId}`, email: createdEmails[1], password, phone: '+250788000002', district: 'Kigali', address: `${runId} Test Street`, openingHours: '08:00–18:00' },
  })
  const pharmacyCookie = pharmacyRegistration.cookie
  const pharmacyUserId = pharmacyRegistration.payload.user.id
  userIds.push(pharmacyUserId)
  const pharmacyId = pharmacyRegistration.payload.user.pharmacy.id
  if (cloudinaryReady) {
    const pharmacyForm = new FormData()
    pharmacyForm.append('image', new Blob([tinyPng()], { type: 'image/png' }), 'api-check.png')
    pharmacyForm.append('purpose', 'pharmacy-photo')
    const pharmacyImage = await expect('POST', '/uploads/images', { cookie: pharmacyCookie, status: 201, form: pharmacyForm })
    uploadedImageIds.push(pharmacyImage.payload.publicId)
    await expect('PATCH', '/auth/profile', { cookie: pharmacyCookie, status: 200, body: { photoUrl: pharmacyImage.payload.url } })
  }
  await expect('GET', '/pharmacy/profile', { cookie: pharmacyCookie, status: 200 })
  await expect('GET', '/pharmacy/settings', { cookie: pharmacyCookie, status: 200 })
  await expect('PATCH', '/pharmacy/settings', { cookie: pharmacyCookie, status: 200, body: { notifyReservationEmail: false, notifyReservationSms: true, notifyLowStock: false } })
  await expect('GET', '/pharmacy/overview', { cookie: pharmacyCookie, status: 200 })
  const inventory = await expect('POST', '/pharmacy/inventory', {
    cookie: pharmacyCookie, status: 201,
    body: { name: `API Check Medicine ${runId}`, category: 'Verification only', form: `Test form ${runId}`, description: 'Temporary record for the backend API verification script.', price: 1200, quantity: 8 },
  })
  const listingId = inventory.payload.item.id
  listingIds.push(listingId)
  medicineIds.push(inventory.payload.item.medicine.id)
  await expect('GET', '/pharmacy/inventory?includeArchived=true', { cookie: pharmacyCookie, status: 200 })
  await expect('PATCH', `/pharmacy/inventory/${listingId}`, { cookie: pharmacyCookie, status: 200, body: { price: 1400, quantity: 9 } })
  result('pharmacy profile, settings, dashboard, inventory create/read/update')

  const offer = await expect('GET', '/catalog/medicines', { status: 200 })
  assert.ok(offer.payload.items.some((item) => item.offers.some((itemOffer) => itemOffer.listingId === listingId)))
  await expect('GET', '/catalog/pharmacies', { status: 200 })
  await expect('GET', `/catalog/pharmacies/${pharmacyId}`, { status: 200 })
  const reservation = await expect('POST', '/reservations', { cookie: patientCookie, status: 201, body: { listingId, quantity: 2 } })
  const firstReservationId = reservation.payload.item.id
  await expect('GET', '/reservations/mine', { cookie: patientCookie, status: 200 })
  await expect('POST', `/reservations/${firstReservationId}/cancel`, { cookie: patientCookie, status: 200 })
  const afterCancel = await expect('GET', '/pharmacy/inventory', { cookie: pharmacyCookie, status: 200 })
  assert.equal(afterCancel.payload.items.find((item) => item.id === listingId).quantity, 9)
  const completionReservation = await expect('POST', '/reservations', { cookie: patientCookie, status: 201, body: { listingId, quantity: 1 } })
  for (const status of ['Confirmed', 'Ready for collection', 'Completed']) await expect('PATCH', `/pharmacy/reservations/${completionReservation.payload.item.id}/status`, { cookie: pharmacyCookie, status: 200, body: { status } })
  await expect('GET', '/pharmacy/reservations?history=true', { cookie: pharmacyCookie, status: 200 })
  result('public catalog, reservation create/cancel, stock restoration, status transitions')

  const adminPassword = `Admin-${randomUUID()}-Aa1!`
  const admin = await prisma.user.create({ data: { name: 'Temporary API Administrator', email: createdEmails[2], passwordHash: await bcrypt.hash(adminPassword, 12), role: 'ADMIN' } })
  userIds.push(admin.id)
  const adminLogin = await expect('POST', '/auth/login', { status: 200, body: { email: createdEmails[2], password: adminPassword } })
  const adminCookie = adminLogin.cookie
  await expect('GET', '/admin/overview', { cookie: adminCookie, status: 200 })
  await expect('GET', '/admin/patients?q=Updated', { cookie: adminCookie, status: 200 })
  await expect('GET', '/admin/pharmacies?verified=false', { cookie: adminCookie, status: 200 })
  await expect('PATCH', `/admin/pharmacies/${pharmacyId}/verification`, { cookie: adminCookie, status: 200, body: { isVerified: true } })
  await expect('PATCH', `/admin/pharmacies/${pharmacyId}/verification`, { cookie: adminCookie, status: 200, body: { isVerified: false } })
  await expect('GET', '/admin/medicines?q=API%20Check', { cookie: adminCookie, status: 200 })
  const createdMedicine = await expect('POST', '/admin/medicines', { cookie: adminCookie, status: 201, body: { name: `API Admin Medicine ${runId}`, category: 'Verification only', form: `Admin test ${runId}`, description: 'Temporary API verification record.' } })
  const adminMedicineId = createdMedicine.payload.item.id
  medicineIds.push(adminMedicineId)
  await expect('PATCH', `/admin/medicines/${adminMedicineId}`, { cookie: adminCookie, status: 200, body: { description: 'Updated temporary record.' } })
  await call('DELETE', `/admin/medicines/${medicineIds[0]}`, { cookie: adminCookie, status: 409 })
  await expect('DELETE', `/admin/medicines/${adminMedicineId}`, { cookie: adminCookie, status: 204 })
  await expect('GET', '/admin/reservations?q=API%20Check', { cookie: adminCookie, status: 200 })
  const adminCancellation = await expect('POST', '/reservations', { cookie: patientCookie, status: 201, body: { listingId, quantity: 1 } })
  await expect('PATCH', `/admin/reservations/${adminCancellation.payload.item.id}/status`, { cookie: adminCookie, status: 200, body: { status: 'Confirmed' } })
  await expect('PATCH', `/admin/reservations/${adminCancellation.payload.item.id}/status`, { cookie: adminCookie, status: 200, body: { status: 'Cancelled' } })
  await expect('GET', '/admin/reports?days=7', { cookie: adminCookie, status: 200 })
  await expect('PATCH', `/admin/patients/${patientId}/status`, { cookie: adminCookie, status: 200, body: { isActive: false } })
  await expect('PATCH', `/admin/patients/${patientId}/status`, { cookie: adminCookie, status: 200, body: { isActive: true } })
  result('admin overview, patients, pharmacy verification, medicine CRUD, reservations, reports')

  const patientLogin = await expect('POST', '/auth/login', { status: 200, body: { email: createdEmails[0], password } })
  const changedPassword = `${password}-Changed`
  await expect('PATCH', '/auth/password', { cookie: patientLogin.cookie, status: 204, body: { currentPassword: password, password: changedPassword } })
  const relogin = await expect('POST', '/auth/login', { status: 200, body: { email: createdEmails[0], password: changedPassword } })
  await expect('POST', '/auth/logout', { cookie: relogin.cookie, status: 204 })
  await call('GET', '/auth/me', { cookie: relogin.cookie, status: 401 })
  result('login, password change, logout, and session revocation')
} catch (error) {
  console.error(`API verification failed: ${error.message}`)
  process.exitCode = 1
} finally {
  try {
    await prisma.reservation.deleteMany({ where: { OR: [{ patientId: { in: userIds } }, { listingId: { in: listingIds } }] } })
    await prisma.inventoryListing.deleteMany({ where: { id: { in: listingIds } } })
    await prisma.passwordResetToken.deleteMany({ where: { userId: { in: userIds } } })
    await prisma.session.deleteMany({ where: { userId: { in: userIds } } })
    await prisma.user.deleteMany({ where: { id: { in: userIds } } })
    await prisma.medicine.deleteMany({ where: { id: { in: medicineIds } } })
  } catch (error) {
    console.error(`Temporary API verification data cleanup failed: ${error.message}`)
    process.exitCode = 1
  }
  for (const publicId of uploadedImageIds) {
    try {
      const destroyed = await cloudinary.uploader.destroy(publicId)
      if (destroyed.result !== 'ok' && destroyed.result !== 'not found') throw new Error('Cloudinary did not confirm removal.')
    } catch (error) {
      console.error(`Temporary Cloudinary image cleanup failed: ${error.message}`)
      process.exitCode = 1
    }
  }
  await prisma.$disconnect()
}

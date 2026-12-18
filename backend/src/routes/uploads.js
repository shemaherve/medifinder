import { Router } from 'express'
import multer from 'multer'
import { z } from 'zod'
import { cloudinary, cloudinaryReady } from '../config/cloudinary.js'
import { loadSession, requireAuth } from '../middleware/requireAuth.js'
import { asyncHandler } from '../utils/asyncHandler.js'

const router = Router()
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) return callback(new Error('Upload a JPG, PNG, or WebP image.'))
    callback(null, true)
  },
})

function sendToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({
      folder,
      resource_type: 'image',
      allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
      transformation: [{ width: 1200, height: 1200, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
    }, (error, result) => error ? reject(error) : resolve(result))
    stream.end(buffer)
  })
}

router.post('/images', loadSession, requireAuth, upload.single('image'), asyncHandler(async (req, res) => {
  if (!cloudinaryReady) return res.status(503).json({ error: 'Image uploads are not configured.' })
  if (!req.file) return res.status(400).json({ error: 'Choose an image to upload.' })
  const { purpose } = z.object({ purpose: z.enum(['avatar', 'pharmacy-photo']) }).parse(req.body)
  if (purpose === 'pharmacy-photo' && req.auth.user.role !== 'PHARMACY') return res.status(403).json({ error: 'Only pharmacy accounts can upload a pharmacy photo.' })
  const folder = `medfinder/${req.auth.user.id}/${purpose}`
  const image = await sendToCloudinary(req.file.buffer, folder)
  res.status(201).json({ url: image.secure_url, publicId: image.public_id, format: image.format, bytes: image.bytes })
}))

export default router

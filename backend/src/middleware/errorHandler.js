export function notFound(_req, res) {
  res.status(404).json({ error: 'The requested endpoint was not found.' })
}

export function errorHandler(error, _req, res, _next) {
  if (error?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON.' })
  }
  if (error?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request body is too large.' })
  }
  if (error?.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'Image must be 5 MB or smaller.' })
  }
  if (error?.name === 'MulterError' || error?.message === 'Upload a JPG, PNG, or WebP image.') {
    return res.status(400).json({ error: error.message || 'The image could not be uploaded.' })
  }
  if (error?.name === 'ZodError') {
    return res.status(400).json({ error: error.issues?.[0]?.message ?? 'Please check the submitted information.' })
  }
  if (error?.code === 'P2002') {
    return res.status(409).json({ error: 'A record with these details already exists.' })
  }
  if (error?.code === 'P2025') {
    return res.status(404).json({ error: 'The requested record was not found.' })
  }
  if (error?.code === 'P2003') {
    return res.status(409).json({ error: 'This record is still in use and cannot be removed.' })
  }
  if (Number.isInteger(error?.statusCode) && error.statusCode >= 400 && error.statusCode < 500) {
    return res.status(error.statusCode).json({ error: error.message })
  }
  console.error('Request failed:', error)
  res.status(500).json({ error: 'Something went wrong. Please try again.' })
}

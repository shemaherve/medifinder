import { apiRequest } from './apiClient'

export const uploadApi = {
  image(file, purpose) {
    const body = new FormData()
    body.append('image', file)
    body.append('purpose', purpose)
    return apiRequest('/uploads/images', { method: 'POST', body })
  },
}

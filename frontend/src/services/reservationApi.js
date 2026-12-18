import { apiRequest } from './apiClient'

export const reservationApi = {
  catalog: (query = '') => apiRequest(`/catalog/medicines${query ? `?q=${encodeURIComponent(query)}` : ''}`),
  mine: () => apiRequest('/reservations/mine'),
  create: (details) => apiRequest('/reservations', { method: 'POST', body: JSON.stringify(details) }),
  cancel: (id) => apiRequest(`/reservations/${id}/cancel`, { method: 'POST' }),
}

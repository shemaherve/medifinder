import { apiRequest } from './apiClient'

export const pharmacyApi = {
  profile: () => apiRequest('/pharmacy/profile'),
  settings: () => apiRequest('/pharmacy/settings'),
  updateSettings: (settings) => apiRequest('/pharmacy/settings', { method: 'PATCH', body: JSON.stringify(settings) }),
  overview: () => apiRequest('/pharmacy/overview'),
  inventory: () => apiRequest('/pharmacy/inventory'),
  createListing: (details) => apiRequest('/pharmacy/inventory', { method: 'POST', body: JSON.stringify(details) }),
  updateListing: (id, patch) => apiRequest(`/pharmacy/inventory/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }),
  removeListing: (id) => apiRequest(`/pharmacy/inventory/${id}`, { method: 'DELETE' }),
  reservations: (history = false) => apiRequest(`/pharmacy/reservations?history=${history}`),
  updateReservation: (id, status) => apiRequest(`/pharmacy/reservations/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
}

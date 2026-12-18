import { apiRequest } from './apiClient'

const withQuery = (path, params = {}) => {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '' && value != null))
  return apiRequest(`${path}${query.size ? `?${query}` : ''}`)
}

export const adminApi = {
  overview: () => apiRequest('/admin/overview'),
  patients: (params) => withQuery('/admin/patients', params),
  updatePatientStatus: (id, isActive) => apiRequest(`/admin/patients/${id}/status`, { method: 'PATCH', body: JSON.stringify({ isActive }) }),
  pharmacies: (params) => withQuery('/admin/pharmacies', params),
  updatePharmacyVerification: (id, isVerified) => apiRequest(`/admin/pharmacies/${id}/verification`, { method: 'PATCH', body: JSON.stringify({ isVerified }) }),
  medicines: (params) => withQuery('/admin/medicines', params),
  createMedicine: (medicine) => apiRequest('/admin/medicines', { method: 'POST', body: JSON.stringify(medicine) }),
  updateMedicine: (id, medicine) => apiRequest(`/admin/medicines/${id}`, { method: 'PATCH', body: JSON.stringify(medicine) }),
  deleteMedicine: (id) => apiRequest(`/admin/medicines/${id}`, { method: 'DELETE' }),
  reservations: (params) => withQuery('/admin/reservations', params),
  updateReservationStatus: (id, status) => apiRequest(`/admin/reservations/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  reports: (days = 30) => withQuery('/admin/reports', { days }),
}

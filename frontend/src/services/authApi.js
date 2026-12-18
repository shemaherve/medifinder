import { apiRequest } from './apiClient'

export const authApi = {
  me: () => apiRequest('/auth/me'),
  login: (credentials) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  registerPatient: (details) => apiRequest('/auth/register/patient', { method: 'POST', body: JSON.stringify(details) }),
  registerPharmacy: (details) => apiRequest('/auth/register/pharmacy', { method: 'POST', body: JSON.stringify(details) }),
  updateProfile: (details) => apiRequest('/auth/profile', { method: 'PATCH', body: JSON.stringify(details) }),
  changePassword: (details) => apiRequest('/auth/password', { method: 'PATCH', body: JSON.stringify(details) }),
  forgotPassword: (email) => apiRequest('/auth/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (details) => apiRequest('/auth/reset-password', { method: 'POST', body: JSON.stringify(details) }),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
}

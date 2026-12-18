import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use((config) => {
  const isAdminRoute = config.url?.startsWith('/api/admin')
  const token = isAdminRoute
    ? localStorage.getItem('blb_admin_token')
    : localStorage.getItem('blb_customer_token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export function getErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  const detail = err?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((d) => d.msg || JSON.stringify(d)).join(', ')
  }
  return err?.message || fallback
}

export function resolveImageUrl(url) {
  if (!url) return '/images/veg-lunch-box.png'
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }
  const normalized = url.startsWith('/') ? url : `/${url}`
  if (normalized.startsWith('/uploads/') && API_BASE_URL) {
    return `${API_BASE_URL.replace(/\/$/, '')}${normalized}`
  }
  return normalized
}

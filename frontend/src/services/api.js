import axios from 'axios'

// One shared Axios instance. In development Vite proxies /api to the backend.
const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || ''}/api`,
  withCredentials: true, // sends the login cookie
  timeout: 15000,
})

// True when the server is down / unreachable (as opposed to a normal 4xx answer)
export const isServerDown = (e) => !e.response || e.response.status >= 500

// Turns an Axios error into a translation key under "errors."
export function errorCode(e) {
  if (!e.response) return 'NETWORK'
  return e.response.data?.code || 'SERVER_ERROR'
}

export default api

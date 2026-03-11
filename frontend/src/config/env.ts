// Environment configuration for frontend
export const config = {
  apiUrl: import.meta.env.VITE_API_URL || 'http://localhost:5000',
  nodeEnv: import.meta.env.VITE_NODE_ENV || 'development',
  isDevelopment: (import.meta.env.VITE_NODE_ENV || 'development') === 'development'
}

// API endpoints
export const apiEndpoints = {
  sessions: `${config.apiUrl}/api/sessions`,
  chat: `${config.apiUrl}/api/chat`,
  upload: `${config.apiUrl}/api/upload`
}

export default config

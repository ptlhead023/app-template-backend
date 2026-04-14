const getOrigins = (env) =>
  (env.ALLOWED_ORIGINS || 'http://localhost:5173').split(',').map(o => o.trim())

const CORS_HEADERS = {
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Credentials': 'true',
}

export const handleCORS = (request, env) => {
  const origin = request.headers.get('Origin') || ''
  const allowed = getOrigins(env).includes(origin)

  return new Response(null, {
    status: 204,
    headers: {
      ...CORS_HEADERS,
      'Access-Control-Allow-Origin': allowed ? origin : '',
    }
  })
}

export const addCORSHeaders = (response, request, env) => {
  const origin = request.headers.get('Origin') || ''
  const allowed = getOrigins(env).includes(origin)
  if (!allowed) return response

  const headers = new Headers(response.headers)
  Object.entries(CORS_HEADERS).forEach(([k, v]) => headers.set(k, v))
  headers.set('Access-Control-Allow-Origin', origin)

  return new Response(response.body, { ...response, headers })
}
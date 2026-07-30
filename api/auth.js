import { createToken, getConfig } from './_lib/admin.mjs'

function send(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(data))
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body
  }
  if (typeof req.body === 'string') {
    return JSON.parse(req.body || '{}')
  }
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return send(res, 405, { error: 'Método no permitido' })
  }

  try {
    const body = await readBody(req)
    const config = getConfig(process.env)

    if (body.username !== config.user || body.password !== config.pass) {
      return send(res, 401, { error: 'Usuario o contraseña incorrectos' })
    }

    const token = createToken(config.user, config.secret)
    return send(res, 200, { token, user: config.user })
  } catch (error) {
    return send(res, 500, { error: error.message || 'Error de autenticación' })
  }
}

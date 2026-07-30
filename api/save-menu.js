import {
  getConfig,
  normalizeMenu,
  verifyToken,
} from './_lib/admin.mjs'
import { saveMenuToDb } from './_lib/mongo.mjs'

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
    const config = getConfig(process.env)
    const auth = req.headers.authorization || ''
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''

    if (!verifyToken(token, config.secret)) {
      return send(res, 401, {
        error: 'Sesión inválida o expirada. Vuelve a iniciar sesión.',
      })
    }

    const body = await readBody(req)
    const menu = normalizeMenu(body.menu)
    const result = await saveMenuToDb(menu, process.env)

    return send(res, 200, {
      ok: true,
      ...result,
      message: 'Menú guardado en MongoDB. La carta se actualiza al instante.',
    })
  } catch (error) {
    return send(res, 500, { error: error.message || 'No se pudo guardar' })
  }
}

import { verifyToken, getConfig } from './_lib/admin.mjs'
import { saveImage, MAX_BYTES } from './_lib/images.mjs'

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
      return send(res, 401, { error: 'Sesión inválida o expirada.' })
    }

    const body = await readBody(req)
    const { filename, contentType, data } = body

    if (!data) {
      return send(res, 400, { error: 'No se recibió la imagen' })
    }

    const buffer = Buffer.from(data, 'base64')
    if (buffer.length > MAX_BYTES) {
      return send(res, 400, { error: 'La imagen no puede superar 2 MB' })
    }

    const id = await saveImage(buffer, filename, contentType, process.env)
    const url = `/api/image/${id}`

    return send(res, 200, { ok: true, url, id })
  } catch (error) {
    return send(res, 500, { error: error.message || 'No se pudo subir la imagen' })
  }
}

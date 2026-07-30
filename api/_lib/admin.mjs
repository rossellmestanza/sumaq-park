import crypto from 'node:crypto'

const DEFAULTS = {
  ADMIN_USER: 'sumaq',
  ADMIN_PASS: 'ParkAdmin26',
  ADMIN_SECRET: 'sumaq-park-admin-secret',
}

export function getConfig(env = process.env) {
  return {
    user: env.ADMIN_USER || DEFAULTS.ADMIN_USER,
    pass: env.ADMIN_PASS || DEFAULTS.ADMIN_PASS,
    secret: env.ADMIN_SECRET || DEFAULTS.ADMIN_SECRET,
  }
}

export function createToken(username, secret) {
  const exp = Date.now() + 1000 * 60 * 60 * 12
  const payload = Buffer.from(JSON.stringify({ u: username, exp })).toString(
    'base64url',
  )
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url')
  return `${payload}.${sig}`
}

export function verifyToken(token, secret) {
  if (!token || !token.includes('.')) return false
  const [payload, sig] = token.split('.')
  const expected = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('base64url')
  if (sig !== expected) return false
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (!data?.exp || Date.now() > data.exp) return false
    return true
  } catch {
    return false
  }
}

export function normalizeMenu(menu) {
  if (!Array.isArray(menu)) {
    throw new Error('El menú debe ser una lista de platos')
  }
  return menu
    .map((item) => {
      const precio = Number(item.precio)
      if (Number.isNaN(precio) || precio < 0) {
        throw new Error(`Precio inválido en: ${item.nombre || 'plato'}`)
      }
      return {
        categoria: String(item.categoria || 'OTROS').trim(),
        subcategoria: item.subcategoria ? String(item.subcategoria).trim() : null,
        nombre: item.nombre ? String(item.nombre).trim() : null,
        descripcion: item.descripcion ? String(item.descripcion).trim() : null,
        precio,
        imagen: item.imagen ? String(item.imagen).trim() : null,
      }
    })
    .filter((item) => item.nombre)
}

import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

const DEFAULTS = {
  ADMIN_USER: 'sumaq',
  ADMIN_PASS: 'ParkAdmin26',
  ADMIN_SECRET: 'sumaq-park-admin-secret',
  GITHUB_OWNER: 'rossellmestanza',
  GITHUB_REPO: 'sumaq-park',
  GITHUB_BRANCH: 'main',
  GITHUB_MENU_PATH: 'src/data/menu.json',
}

export function getConfig(env = process.env) {
  return {
    user: env.ADMIN_USER || DEFAULTS.ADMIN_USER,
    pass: env.ADMIN_PASS || DEFAULTS.ADMIN_PASS,
    secret: env.ADMIN_SECRET || DEFAULTS.ADMIN_SECRET,
    githubToken: env.GITHUB_TOKEN || '',
    owner: env.GITHUB_OWNER || DEFAULTS.GITHUB_OWNER,
    repo: env.GITHUB_REPO || DEFAULTS.GITHUB_REPO,
    branch: env.GITHUB_BRANCH || DEFAULTS.GITHUB_BRANCH,
    menuPath: env.GITHUB_MENU_PATH || DEFAULTS.GITHUB_MENU_PATH,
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
  return menu.map((item) => {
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
}

export function localMenuPath(rootDir) {
  return path.join(rootDir, 'src', 'data', 'menu.json')
}

export function saveMenuLocal(rootDir, menu) {
  const file = localMenuPath(rootDir)
  const content = `${JSON.stringify(menu, null, 2)}\n`
  fs.writeFileSync(file, content, 'utf8')
  return { mode: 'local', path: 'src/data/menu.json' }
}

export async function saveMenuGitHub(config, menu) {
  if (!config.githubToken) {
    throw new Error(
      'Falta GITHUB_TOKEN en Vercel. Sin eso no se puede guardar en el código en producción.',
    )
  }

  const content = `${JSON.stringify(menu, null, 2)}\n`
  const apiBase = `https://api.github.com/repos/${config.owner}/${config.repo}/contents/${config.menuPath}`
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${config.githubToken}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'sumaq-park-admin',
  }

  let sha
  const current = await fetch(`${apiBase}?ref=${config.branch}`, { headers })
  if (current.ok) {
    const data = await current.json()
    sha = data.sha
  } else if (current.status !== 404) {
    const err = await current.text()
    throw new Error(`No se pudo leer menu.json en GitHub: ${err}`)
  }

  const body = {
    message: 'chore: update menu from admin panel',
    content: Buffer.from(content, 'utf8').toString('base64'),
    branch: config.branch,
  }
  if (sha) body.sha = sha

  const res = await fetch(apiBase, {
    method: 'PUT',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`GitHub no guardó el menú: ${err}`)
  }

  return {
    mode: 'github',
    path: config.menuPath,
    redeploy: true,
  }
}

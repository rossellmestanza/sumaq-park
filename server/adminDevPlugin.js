import { loadEnv } from 'vite'
import fs from 'node:fs'
import path from 'node:path'
import {
  createToken,
  getConfig,
  normalizeMenu,
  verifyToken,
} from '../api/_lib/admin.mjs'
import { getMenuFromDb, saveMenuToDb } from '../api/_lib/mongo.mjs'
import { saveImage, getImageStream, MAX_BYTES } from '../api/_lib/images.mjs'

async function readJson(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? JSON.parse(raw) : {}
}

function json(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.end(JSON.stringify(data))
}

function readFallbackMenu(rootDir) {
  const file = path.join(rootDir, 'src', 'data', 'menu.json')
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

export function adminDevPlugin(rootDir) {
  return {
    name: 'sumaq-admin-api',
    configureServer(server) {
      const env = {
        ...process.env,
        ...loadEnv(server.config.mode, rootDir, ''),
      }

      server.middlewares.use(async (req, res, next) => {
        try {
          const url = new URL(req.url, 'http://localhost')

          if (url.pathname === '/api/auth' && req.method === 'POST') {
            const body = await readJson(req)
            const config = getConfig(env)
            if (body.username !== config.user || body.password !== config.pass) {
              return json(res, 401, { error: 'Usuario o contraseña incorrectos' })
            }
            const token = createToken(config.user, config.secret)
            return json(res, 200, { token, user: config.user })
          }

          if (url.pathname === '/api/menu' && req.method === 'GET') {
            try {
              const menu = await getMenuFromDb(env)
              if (menu?.length) {
                return json(res, 200, { menu, source: 'mongodb' })
              }
            } catch {
              // fallback below
            }
            const menu = readFallbackMenu(rootDir)
            return json(res, 200, { menu, source: 'fallback' })
          }

          if (url.pathname === '/api/save-menu' && req.method === 'POST') {
            const config = getConfig(env)
            const auth = req.headers.authorization || ''
            const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
            if (!verifyToken(token, config.secret)) {
              return json(res, 401, {
                error: 'Sesión inválida o expirada. Vuelve a iniciar sesión.',
              })
            }
            const body = await readJson(req)
            const menu = normalizeMenu(body.menu)
            const result = await saveMenuToDb(menu, env)
            return json(res, 200, {
              ok: true,
              ...result,
              message: 'Menú guardado en MongoDB.',
            })
          }

          if (url.pathname === '/api/upload-image' && req.method === 'POST') {
            const config = getConfig(env)
            const auth = req.headers.authorization || ''
            const token = auth.startsWith('Bearer ') ? auth.slice(7) : ''
            if (!verifyToken(token, config.secret)) {
              return json(res, 401, {
                error: 'Sesión inválida o expirada. Vuelve a iniciar sesión.',
              })
            }
            const body = await readJson(req)
            const { filename, contentType, data } = body
            if (!data) {
              return json(res, 400, { error: 'No se recibió la imagen' })
            }
            const buffer = Buffer.from(data, 'base64')
            if (buffer.length > MAX_BYTES) {
              return json(res, 400, { error: 'La imagen no puede superar 2 MB' })
            }
            const id = await saveImage(buffer, filename, contentType, env)
            return json(res, 200, { ok: true, url: `/api/image/${id}`, id })
          }

          const imageMatch = url.pathname.match(/^\/api\/image\/([a-f0-9]{24})$/)
          if (imageMatch && req.method === 'GET') {
            const image = await getImageStream(imageMatch[1], env)
            if (!image) {
              res.statusCode = 404
              return res.end('Imagen no encontrada')
            }
            res.statusCode = 200
            res.setHeader('Content-Type', image.contentType)
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
            await new Promise((resolve, reject) => {
              image.stream.on('error', reject)
              image.stream.on('end', resolve)
              image.stream.pipe(res)
            })
            return
          }
        } catch (error) {
          return json(res, 500, { error: error.message || 'Error del servidor' })
        }
        next()
      })
    },
  }
}

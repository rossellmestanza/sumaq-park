import { getMenuFromDb } from './_lib/mongo.mjs'

function send(res, status, data) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(data))
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return send(res, 405, { error: 'Método no permitido' })
  }

  try {
    const menu = await getMenuFromDb(process.env)
    if (!menu?.length) {
      return send(res, 404, { error: 'La carta aún no está en MongoDB. Ejecuta npm run seed:mongo.' })
    }
    return send(res, 200, { menu, source: 'mongodb' })
  } catch (error) {
    return send(res, 500, { error: error.message || 'No se pudo cargar la carta' })
  }
}

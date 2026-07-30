import { getImageStream } from '../_lib/images.mjs'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.statusCode = 405
    return res.end('Método no permitido')
  }

  const id = req.query?.id
  if (!id) {
    res.statusCode = 400
    return res.end('ID requerido')
  }

  try {
    const image = await getImageStream(id, process.env)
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
  } catch {
    res.statusCode = 404
    res.end('Imagen no encontrada')
  }
}

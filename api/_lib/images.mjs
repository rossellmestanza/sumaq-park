import { GridFSBucket, ObjectId } from 'mongodb'
import { connectMongo } from './mongo.mjs'

const BUCKET = 'images'
const MAX_BYTES = 2 * 1024 * 1024

export async function saveImage(buffer, filename, contentType, env = process.env) {
  if (buffer.length > MAX_BYTES) {
    throw new Error('La imagen no puede superar 2 MB')
  }
  if (!contentType?.startsWith('image/')) {
    throw new Error('Solo se permiten archivos de imagen')
  }

  const { db } = await connectMongo(env)
  const bucket = new GridFSBucket(db, { bucketName: BUCKET })

  return new Promise((resolve, reject) => {
    const upload = bucket.openUploadStream(filename || 'image.jpg', {
      contentType,
      metadata: { uploadedAt: new Date() },
    })
    upload.on('error', reject)
    upload.on('finish', () => resolve(upload.id.toString()))
    upload.end(buffer)
  })
}

export async function getImageStream(id, env = process.env) {
  const { db } = await connectMongo(env)
  const bucket = new GridFSBucket(db, { bucketName: BUCKET })
  const _id = new ObjectId(id)

  const files = await bucket.find({ _id }).toArray()
  if (!files.length) return null

  return {
    stream: bucket.openDownloadStream(_id),
    contentType: files[0].contentType || 'image/jpeg',
  }
}

export { MAX_BYTES }

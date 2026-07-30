import { MongoClient } from 'mongodb'

const MENU_ID = 'main'

let cachedClient = null
let cachedDb = null

export function getMongoConfig(env = process.env) {
  const uri = env.MONGODB_URI || ''
  const dbName = env.MONGODB_DB || 'sumaqpark'
  return { uri, dbName }
}

export async function connectMongo(env = process.env) {
  const { uri, dbName } = getMongoConfig(env)
  if (!uri) {
    throw new Error(
      'Falta MONGODB_URI. Configúrala en Vercel o en tu archivo .env local.',
    )
  }

  if (cachedClient && cachedDb) {
    return { client: cachedClient, db: cachedDb }
  }

  const client = new MongoClient(uri)
  await client.connect()
  cachedClient = client
  cachedDb = client.db(dbName)
  return { client, db: cachedDb }
}

export async function getMenuFromDb(env = process.env) {
  const { db } = await connectMongo(env)
  const doc = await db.collection('menu').findOne({ _id: MENU_ID })
  return doc?.items || null
}

export async function saveMenuToDb(menu, env = process.env) {
  const { db } = await connectMongo(env)
  await db.collection('menu').updateOne(
    { _id: MENU_ID },
    {
      $set: {
        items: menu,
        updatedAt: new Date(),
      },
    },
    { upsert: true },
  )
  return { mode: 'mongodb', count: menu.length }
}

export { MENU_ID }

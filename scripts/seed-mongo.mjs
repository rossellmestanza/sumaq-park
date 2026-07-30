import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { saveMenuToDb } from '../api/_lib/mongo.mjs'

const rootDir = path.dirname(fileURLToPath(import.meta.url))
const menuFile = path.join(rootDir, '../src/data/menu.json')

async function main() {
  const menu = JSON.parse(fs.readFileSync(menuFile, 'utf8'))
  const result = await saveMenuToDb(menu)
  console.log(`Carta cargada en MongoDB: ${result.count} platos`)
}

main().catch((err) => {
  console.error(err.message)
  process.exit(1)
})

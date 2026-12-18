import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import 'dotenv/config'
import pool from '../config/db.js'

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const schemaPath = path.join(currentDir, 'schema.sql')

async function init() {
  const sql = await readFile(schemaPath, 'utf8')
  const client = await pool.connect()

  try {
    await client.query(sql)

    const tables = await client.query(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'public'
         AND table_name IN ('users', 'posts', 'comments')
       ORDER BY table_name`
    )

    console.log('Database initialized successfully.')
    console.log('Tables:', tables.rows.map((row) => row.table_name).join(', '))
  } catch (error) {
    console.error('Database initialization failed:', error.message)
    process.exitCode = 1
  } finally {
    client.release()
    await pool.end()
  }
}

init()

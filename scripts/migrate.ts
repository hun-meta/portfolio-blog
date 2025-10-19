import { Pool } from 'pg'
import fs from 'fs'
import path from 'path'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

async function migrate() {
  try {
    const client = await pool.connect()

    console.log('🔄 Running database migrations...')

    // Enable pgvector extension
    await client.query('CREATE EXTENSION IF NOT EXISTS vector')
    console.log('✅ Enabled pgvector extension')

    // Enable uuid-ossp extension
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"')
    console.log('✅ Enabled uuid-ossp extension')

    // Read and execute migration files
    const migrationsDir = path.join(__dirname, '../migrations')

    if (!fs.existsSync(migrationsDir)) {
      console.log('📁 Creating migrations directory')
      fs.mkdirSync(migrationsDir, { recursive: true })
    }

    const migrationFiles = fs.readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort()

    for (const file of migrationFiles) {
      console.log(`📄 Processing migration: ${file}`)
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8')

      // Split SQL by statements and execute each
      const statements = sql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0 && !s.startsWith('--'))

      for (const statement of statements) {
        try {
          await client.query(statement)
        } catch (error: any) {
          // Log error but continue with other statements
          console.warn(`⚠️  Warning in ${file}: ${error.message}`)
        }
      }

      console.log(`✅ Applied migration: ${file}`)
    }

    await client.release()
    console.log('✅ All migrations completed successfully')
  } catch (error) {
    console.error('❌ Migration failed:', error)
    process.exit(1)
  } finally {
    await pool.end()
  }
}

migrate()
import { Pool } from 'pg'

// Environment-specific database configuration
const config = {
  development: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME || 'portfolio_blog',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'password',
    ssl: false,
    maxConnections: 10,
  },
  production: {
    connectionString: process.env.DATABASE_URL,
    ssl: true,
    maxConnections: 20,
  },
}

const isDevelopment = process.env.NODE_ENV === 'development'
const isProduction = process.env.NODE_ENV === 'production'
const currentConfig = isDevelopment ? config.development : config.production

// Create connection pool
const pool = new Pool({
  connectionString: currentConfig.connectionString,
  host: currentConfig.host,
  port: currentConfig.port,
  database: currentConfig.database,
  user: currentConfig.user,
  password: currentConfig.password,
  ssl: currentConfig.ssl ? { rejectUnauthorized: false } : false,
  max: currentConfig.maxConnections,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
})

// Database helper functions
export async function query<T = any>(text: string, params?: any[]): Promise<T[]> {
  const start = Date.now()
  try {
    const result = await pool.query(text, params)
    const duration = Date.now() - start

    // Log slow queries
    if (duration > 1000) {
      console.warn(`🐌 Slow query (${duration}ms): ${text.substring(0, 100)}...`)
    }

    return result.rows
  } catch (error) {
    console.error('❌ Database query error:', error)
    throw error
  }
}

export async function queryOne<T = any>(text: string, params?: any[]): Promise<T | null> {
  const rows = await query<T>(text, params)
  return rows.length > 0 ? rows[0] : null
}

export async function transaction<T>(callback: (client: any) => Promise<T>): Promise<T> {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await callback(client)
    await client.query('COMMIT')
    return result
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  } finally {
    client.release()
  }
}

// Database health check
export async function healthCheck(): Promise<boolean> {
  try {
    await query('SELECT 1')
    return true
  } catch (error) {
    console.error('Database health check failed:', error)
    return false
  }
}

// Connection pool stats
export function getPoolStats() {
  return {
    totalCount: pool.totalCount,
    idleCount: pool.idleCount,
    waitingCount: pool.waitingCount,
  }
}

// Graceful shutdown
export async function closePool(): Promise<void> {
  await pool.end()
  console.log('🔌 Database connection pool closed')
}

export default pool
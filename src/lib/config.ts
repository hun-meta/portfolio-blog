import { EnvironmentConfig } from '@/types'

// Environment-specific database configuration
const config = {
  development: {
    database: {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'portfolio_blog',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'password',
      ssl: false,
      maxConnections: 10,
    },
    storage: {
      provider: (process.env.NODE_ENV === 'development' ? 'minio' : 'aws') as 'minio' | 'aws',
      region: process.env.AWS_REGION || 'us-east-1',
      bucket: process.env.AWS_S3_BUCKET || 'dev-portfolio-blog',
      ...(process.env.NODE_ENV === 'development' ? {
        endpoint: process.env.MINIO_ENDPOINT || 'http://localhost:9000',
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'minioadmin',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'minioadmin',
      } : {}),
    },
    ai: {
      provider: 'openai' as const,
      apiKey: process.env.OPENAI_API_KEY || '',
      models: {
        chat: 'gpt-4-turbo-preview',
        embedding: 'text-embedding-ada-002',
        fastChat: 'gpt-3.5-turbo',
      },
    },
    auth: {
      providers: ['google', 'github'] as ('google' | 'github')[],
      secret: process.env.NEXTAUTH_SECRET || 'dev-secret-key',
      url: process.env.NEXTAUTH_URL || 'http://localhost:3000',
    },
  },
  production: {
    database: {
      host: process.env.RDS_HOST || '',
      port: parseInt(process.env.RDS_PORT || '5432'),
      database: process.env.RDS_DATABASE || '',
      user: process.env.RDS_USERNAME || '',
      password: process.env.RDS_PASSWORD || '',
      ssl: true,
      maxConnections: 20,
    },
    storage: {
      provider: 'aws' as const,
      region: process.env.AWS_REGION || 'us-east-1',
      bucket: process.env.AWS_S3_BUCKET || '',
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
    ai: {
      provider: 'openai' as const,
      apiKey: process.env.OPENAI_API_KEY!,
      models: {
        chat: 'gpt-4-turbo-preview',
        embedding: 'text-embedding-ada-002',
        fastChat: 'gpt-3.5-turbo',
      },
    },
    auth: {
      providers: ['google', 'github'] as ('google' | 'github')[],
      secret: process.env.NEXTAUTH_SECRET!,
      url: process.env.NEXTAUTH_URL!,
    },
  },
} as const

// Environment detection
export const isDevelopment = process.env.NODE_ENV === 'development'
export const isProduction = process.env.NODE_ENV === 'production'
export const isTest = process.env.NODE_ENV === 'test'

// Get current environment configuration
export const currentConfig: EnvironmentConfig = isDevelopment ? config.development : config.production

// Validation functions
export function validateConfig(): { isValid: boolean; errors: string[] } {
  const errors: string[] = []

  // Validate database configuration
  if (isDevelopment) {
    if (!currentConfig.database.host) errors.push('Database host is required')
    if (!currentConfig.database.password) errors.push('Database password is required')
  } else {
    if (!currentConfig.database.host) errors.push('RDS host is required')
    if (!currentConfig.database.user) errors.push('RDS username is required')
    if (!currentConfig.database.password) errors.push('RDS password is required')
    if (!currentConfig.database.database) errors.push('RDS database name is required')
  }

  // Validate storage configuration
  if (!currentConfig.storage.bucket) errors.push('S3 bucket name is required')

  // Validate AI configuration
  if (!currentConfig.ai.apiKey) {
    errors.push('OpenAI API key is required for AI features')
  }

  // Validate authentication configuration
  if (!currentConfig.auth.secret) {
    errors.push('NextAuth secret is required')
  }
  if (currentConfig.auth.secret.length < 32) {
    errors.push('NextAuth secret must be at least 32 characters')
  }

  // Validate OAuth providers
  const requiredProviders = ['google', 'github']
  const missingProviders = requiredProviders.filter(provider =>
    !process.env[`GOOGLE_CLIENT_ID`] && provider === 'google' ||
    !process.env[`GITHUB_CLIENT_ID`] && provider === 'github'
  )

  if (missingProviders.length > 0) {
    errors.push(`OAuth provider credentials missing for: ${missingProviders.join(', ')}`)
  }

  return {
    isValid: errors.length === 0,
    errors,
  }
}

// Feature flags
export const features = {
  ai: !!currentConfig.ai.apiKey,
  fileUpload: !!currentConfig.storage.bucket,
  authentication: !!currentConfig.auth.secret,
  comments: true, // Always enabled
  search: true, // Always enabled
  analytics: true, // Always enabled
}

// App constants
export const constants = {
  // File upload limits
  maxFileSize: 100 * 1024 * 1024, // 100MB
  allowedImageTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
  allowedVideoTypes: ['video/mp4', 'video/webm', 'video/quicktime'],
  allowedDocumentTypes: ['application/pdf', 'text/plain', 'text/markdown'],

  // Pagination
  defaultPageSize: 20,
  maxPageSize: 100,

  // Comments
  maxCommentLength: 2000,

  // Search
  maxSearchResults: 50,

  // AI
  maxChatHistory: 20,
  suggestedQuestionsCount: 3,
  embeddingDimension: 1536,

  // Cache
  cacheMaxAge: 60 * 60, // 1 hour
  cdnMaxAge: 24 * 60 * 60, // 24 hours

  // Rate limiting
  rateLimitWindow: 15 * 60 * 1000, // 15 minutes
  rateLimitMax: 100, // Max requests per window
} as const

// Helper functions
export function getPublicUrl(): string {
  return process.env.NEXT_PUBLIC_APP_URL || (isDevelopment ? 'http://localhost:3000' : '')
}

export function isAdminEmail(email: string): boolean {
  const adminEmails = process.env.ADMIN_EMAILS?.split(',') || []
  return adminEmails.includes(email)
}

export function generateProjectSlug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export function sanitizeFilename(filename: string): string {
  return filename
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, '-')
    .replace(/--+/g, '-')
    .replace(/^-|-$/g, '')
}

export default currentConfig
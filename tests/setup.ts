import { vi } from 'vitest'
import { config } from '@vue/test-utils'

// Mock Next.js router
vi.mock('next/router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    pathname: '/',
    query: {},
    asPath: '/',
    events: {
      on: vi.fn(),
      off: vi.fn(),
      emit: vi.fn(),
    },
  }),
  default: {
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    pathname: '/',
    query: {},
    asPath: '/',
    events: {
      on: vi.fn(),
      off: vi.fn(),
      emit: vi.fn(),
    },
  },
}))

// Mock Next.js navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
  useServerInsertedHTML: () => null,
}))

// Mock Next.js image
vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: any) => ({
    type: 'img',
    props: { src, alt, ...props }
  }),
}))

// Mock Next.js link
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: any) => ({
    type: 'a',
    props: { href, ...props, children }
  }),
}))

// Mock Next.js dynamic
vi.mock('next/dynamic', () => ({
  default: (loader: any, options?: any) => {
    if (options?.ssr === false) {
      return loader()
    }
    return loader()
  },
}))

// Mock Next.js Head
vi.mock('next/head', () => ({
  default: ({ children }: any) => ({
    type: 'div',
    props: { children }
  }),
}))

// Mock environment variables
process.env.NODE_ENV = 'test'
process.env.NEXTAUTH_SECRET = 'test-secret-key'
process.env.NEXTAUTH_URL = 'http://localhost:3000'
process.env.OPENAI_API_KEY = 'test-openai-key'
process.env.AWS_ACCESS_KEY_ID = 'test-aws-key'
process.env.AWS_SECRET_ACCESS_KEY = 'test-aws-secret'
process.env.AWS_S3_BUCKET = 'test-bucket'
process.env.AWS_REGION = 'us-east-1'
process.env.DB_HOST = 'localhost'
process.env.DB_PORT = '5432'
process.env.DB_NAME = 'test_portfolio_blog'
process.env.DB_USER = 'postgres'
process.env.DB_PASSWORD = 'password'

// Global test setup
global.vi = vi

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// Mock IntersectionObserver
global.IntersectionObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}))

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}))

// Mock fetch
global.fetch = vi.fn()

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}
global.localStorage = localStorageMock as any

// Mock sessionStorage
const sessionStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}
global.sessionStorage = sessionStorageMock as any

// Console methods
global.console = {
  ...console,
  log: vi.fn(),
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
}

// Mock process.env
vi.mock('../../src/lib/config', () => ({
  isDevelopment: true,
  isProduction: false,
  isTest: true,
  currentConfig: {
    database: {
      host: 'localhost',
      port: 5432,
      database: 'test_portfolio_blog',
      user: 'postgres',
      password: 'password',
      ssl: false,
      maxConnections: 10,
    },
    storage: {
      provider: 'aws',
      region: 'us-east-1',
      bucket: 'test-bucket',
      accessKeyId: 'test-aws-key',
      secretAccessKey: 'test-aws-secret',
    },
    ai: {
      provider: 'openai',
      apiKey: 'test-openai-key',
      models: {
        chat: 'gpt-4-turbo-preview',
        embedding: 'text-embedding-ada-002',
        fastChat: 'gpt-3.5-turbo',
      },
    },
    auth: {
      providers: ['google', 'github'],
      secret: 'test-secret-key',
      url: 'http://localhost:3000',
    },
  },
  validateConfig: () => ({ isValid: true, errors: [] }),
  features: {
    ai: true,
    fileUpload: true,
    authentication: true,
    comments: true,
    search: true,
    analytics: true,
  },
  constants: {
    maxFileSize: 100 * 1024 * 1024,
    allowedImageTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'],
    allowedVideoTypes: ['video/mp4', 'video/webm', 'video/quicktime'],
    allowedDocumentTypes: ['application/pdf', 'text/plain', 'text/markdown'],
    defaultPageSize: 20,
    maxPageSize: 100,
    maxCommentLength: 2000,
    maxSearchResults: 50,
    maxChatHistory: 20,
    suggestedQuestionsCount: 3,
    embeddingDimension: 1536,
    cacheMaxAge: 60 * 60,
    cdnMaxAge: 24 * 60 * 60,
    rateLimitWindow: 15 * 60 * 1000,
    rateLimitMax: 100,
  },
  getPublicUrl: () => 'http://localhost:3000',
  isAdminEmail: (email: string) => email === 'admin@test.com',
  generateProjectSlug: (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
  sanitizeFilename: (filename: string) => filename.toLowerCase().replace(/[^a-z0-9.-]/g, '-'),
}))
// Database type definitions based on the schema

// Portfolio Project types
export interface PortfolioProject {
  id: string
  title: string
  overview: string
  category: 'web-app' | 'mobile-app' | 'api' | 'tool' | 'other'
  technologies: string[]
  media_files: string[]
  links: ProjectLink[]
  video_embeds: VideoEmbed[]
  content_embedding: number[]
  is_published: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface ProjectLink {
  title: string
  url: string
  type?: 'website' | 'github' | 'demo' | 'other'
}

export interface VideoEmbed {
  title: string
  url: string
  thumbnail_url?: string
}

// Comment types
export type CommentStatus = 'pending' | 'approved' | 'rejected' | 'flagged'

export interface Comment {
  id: string
  project_id: string
  parent_id?: string | null
  author_name: string
  author_email: string
  author_website?: string
  content: string
  status: CommentStatus
  flagged_by?: string
  flag_reason?: string
  depth: number
  reply_count: number
  ip_address?: string
  user_agent?: string
  created_at: string
  updated_at: string
  replies?: Comment[] // Optional for convenience in UI
}

// Media Asset types
export interface MediaAsset {
  id: string
  project_id: string
  file_url: string
  file_type: 'image' | 'video' | 'document'
  file_name: string
  file_size: number
  mime_type: string
  s3_key: string
  s3_bucket: string
  s3_region: string
  cdn_url?: string
  width?: number
  height?: number
  duration_seconds?: number
  thumbnail_url?: string
  optimized: boolean
  created_at: string
}

// Project Document types
export interface ProjectDocument {
  id: string
  project_id: string
  title: string
  content: string
  content_type: string
  embedding: number[]
  source_url?: string
  file_size?: number
  processing_status: 'pending' | 'processing' | 'completed' | 'failed'
  error_message?: string
  created_at: string
  updated_at: string
}

// Comment types
export interface Comment {
  id: string
  project_id: string
  content: string
  ip_address: string
  user_agent?: string
  referrer?: string
  is_approved: boolean
  is_spam: boolean
  spam_score: number
  admin_reply?: string
  created_at: string
  updated_at: string
}

// Admin User types
export interface AdminUser {
  id: string
  email: string
  name: string
  avatar_url?: string
  is_active: boolean
  last_login?: string
  login_count: number
  failed_login_attempts: number
  locked_until?: string
  created_at: string
  updated_at: string
}

// AI and Search types
export interface SimilarProjectResult {
  id: string
  title: string
  overview: string
  category: string
  technologies: string[]
  similarity: number
  rank_score: number
}

export interface SearchResult {
  id: string
  title: string
  overview: string
  category: string
  technologies: string[]
  search_rank: number
  custom_rank: number
  combined_rank: number
}

export interface DocumentSearchResult {
  id: string
  title: string
  content: string
  content_type: string
  similarity: number
  relevance_score: number
}

// API Response types
export interface APIResponse<T = any> {
  success: boolean
  message?: string
  data?: T
  error?: {
    message: string
    code: string
    details?: any
  }
}

export interface PaginatedResponse<T> extends APIResponse<T[]> {
  data: T[]
  pagination: {
    total: number
    page: number
    limit: number
    hasMore: boolean
  }
}

// Form types
export interface ProjectFormData {
  title: string
  overview: string
  category: PortfolioProject['category']
  technologies: string[]
  links: ProjectLink[]
  video_embeds: VideoEmbed[]
  is_published: boolean
  sort_order: number
}

export interface CommentFormData {
  content: string
}

export interface AdminUserFormData {
  name: string
  email: string
}

// File upload types
export interface FileUploadResult {
  url: string
  key: string
  size: number
  type: string
}

// Chat/AI types
export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

export interface ChatSession {
  id: string
  project_id: string
  messages: ChatMessage[]
  created_at: string
  updated_at: string
}

export interface SuggestedQuestion {
  id: string
  text: string
  project_id: string
}

// Authentication types (NextAuth)
export interface ExtendedUser {
  id: string
  email?: string | null
  name?: string | null
  image?: string | null
  role?: string
}

export interface ExtendedSession {
  user: ExtendedUser
  expires: string
}

// Environment configuration types
export interface EnvironmentConfig {
  database: {
    host: string
    port: number
    database: string
    user: string
    password: string
    ssl: boolean
    maxConnections: number
  }
  storage: {
    provider: 'aws' | 'minio'
    region: string
    bucket: string
    accessKeyId?: string
    secretAccessKey?: string
    endpoint?: string // For MinIO
  }
  ai: {
    provider: 'openai'
    apiKey: string
    models: {
      chat: string
      embedding: string
      fastChat: string
    }
  }
  auth: {
    providers: ('google' | 'github')[]
    secret: string
    url: string
  }
}

// Health check types
export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy'
  timestamp: string
  services: {
    database: 'healthy' | 'unhealthy' | 'misconfigured'
    storage: 'healthy' | 'unhealthy' | 'misconfigured'
    ai: 'healthy' | 'misconfigured' | 'unhealthy'
  }
  uptime: number
  version: string
}

// Analytics types
export interface ProjectAnalytics {
  project_id: string
  view_count: number
  last_viewed: string
  created_at: string
  updated_at: string
}

// Search and filtering types
export interface SearchFilters {
  category?: PortfolioProject['category']
  technologies?: string[]
  search?: string
  limit?: number
  offset?: number
  sort_by?: 'relevance' | 'date' | 'title'
}

// Component props types
export interface ProjectCardProps {
  project: PortfolioProject
  onClick?: (project: PortfolioProject) => void
}

export interface ProjectDetailProps {
  project: PortfolioProject
  relatedProjects?: PortfolioProject[]
}

export interface CommentSectionProps {
  projectId: string
  comments: Comment[]
  onCommentSubmit: (comment: CommentFormData) => void
  isAdmin?: boolean
}

export interface ChatInterfaceProps {
  projectId: string
  suggestedQuestions: SuggestedQuestion[]
  onSendMessage: (message: string) => void
  messages: ChatMessage[]
  isLoading?: boolean
}
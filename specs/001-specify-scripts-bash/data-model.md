# Data Model: Portfolio Blog (AWS RDS + Docker Strategy)

**Created**: 2025-10-18
**Feature**: Portfolio Blog System
**Database**: AWS RDS PostgreSQL 15 (production) + Docker PostgreSQL 15 (development)

## Deployment Architecture

### Production Environment (AWS)
- **Database**: AWS RDS PostgreSQL 15 with pgvector extension
- **Hosting**: AWS Amplify
- **Storage**: AWS S3 with CloudFront CDN
- **Authentication**: NextAuth.js with OAuth providers
- **AI Integration**: OpenAI API with Vercel AI SDK

### Development Environment (Docker)
- **Database**: PostgreSQL 15 with pgvector in Docker container
- **Application**: Next.js 15 in Docker container
- **Storage**: Local MinIO (S3-compatible) or AWS S3 with environment variables
- **Testing**: Vitest + Playwright in Docker environment

## Entity Relationship Diagram

```
┌─────────────────┐       ┌─────────────────┐       ┌─────────────────┐
│  admin_users    │       │portfolio_projects│       │    comments     │
├─────────────────┤       ├─────────────────┤       ├─────────────────┤
│ id (UUID) PK    │◄──────┤ id (UUID) PK    │◄──────┤ id (UUID) PK    │
│ email (TEXT)    │       │ title (TEXT)     │       │ project_id (FK) │
│ name (TEXT)     │       │ overview (TEXT)  │       │ content (TEXT)  │
│ avatar_url(TEXT)│       │ category (TEXT)  │       │ ip_address (INET)│
│ created_at (TS) │       │ technologies (ARR│       │ user_agent (TEXT)│
│ updated_at (TS) │       │ media_files (ARR│       │ is_approved(BOOL)│
│ is_active (BOOL)│       │ links (JSONB)    │       │ is_spam (BOOL)   │
│ last_login (TS) │       │ video_embeds(JSONB│       │ admin_reply(TEXT)│
└─────────────────┘       │ content_embedding│       │ created_at (TS) │
                          │ (VECTOR)         │       │ updated_at (TS) │
                          │ is_published(BOOL)│       └─────────────────┘
                          │ sort_order (INT) │
                          │ created_at (TS) │       ┌─────────────────┐
                          │ updated_at (TS) │       │  media_assets   │
                          └─────────────────┘       ├─────────────────┤
                                                        │ id (UUID) PK    │
                                                        │ project_id (FK) │
                                                        │ file_url (TEXT) │
                                                        │ file_type (ENUM)│
                                                        │ file_name (TEXT)│
                                                        │ file_size (BIGINT)│
                                                        │ mime_type (TEXT)│
                                                        │ s3_key (TEXT)   │
                                                        │ s3_bucket (TEXT)│
                                                        │ width (INT)     │
                                                        │ height (INT)    │
                                                        │ duration (INT) │
                                                        │ created_at (TS) │
                                                        └─────────────────┘

┌─────────────────┐
│project_documents│
├─────────────────┤
│ id (UUID) PK    │
│ project_id (FK) │
│ title (TEXT)    │
│ content (TEXT)  │
│ content_type(TEXT)│
│ embedding (VEC) │
│ source_url(TEXT)│
│ created_at (TS) │
└─────────────────┘
```

## Database Schema

### Environment-Specific Configuration

#### Production (AWS RDS)
```sql
-- RDS-specific configurations
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Performance optimizations for RDS
ALTER SYSTEM SET shared_preload_libraries = 'vector';
ALTER SYSTEM SET max_connections = 200;
ALTER SYSTEM SET shared_buffers = '256MB';
ALTER SYSTEM SET effective_cache_size = '1GB';
```

#### Development (Docker)
```sql
-- Docker-specific configurations
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Development optimizations
ALTER SYSTEM SET max_connections = 100;
ALTER SYSTEM SET shared_buffers = '128MB';
```

### Core Tables

#### portfolio_projects
Main entity representing portfolio projects with AI-ready content embeddings.

```sql
CREATE TABLE portfolio_projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  overview TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('web-app', 'mobile-app', 'api', 'tool', 'other')),
  technologies TEXT[] NOT NULL DEFAULT '{}',
  media_files UUID[] DEFAULT '{}',
  links JSONB DEFAULT '[]'::jsonb,
  video_embeds JSONB DEFAULT '[]'::jsonb,
  content_embedding VECTOR(1536), -- OpenAI ada-002 embeddings
  is_published BOOLEAN DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT title_not_empty CHECK (length(trim(title)) > 0),
  CONSTRAINT overview_not_empty CHECK (length(trim(overview)) > 0),
  CONSTRAINT sort_order_non_negative CHECK (sort_order >= 0)
);

-- Production-optimized indexes
CREATE INDEX idx_projects_category ON portfolio_projects(category);
CREATE INDEX idx_projects_published ON portfolio_projects(is_published) WHERE is_published = true;
CREATE INDEX idx_projects_sort_order ON portfolio_projects(sort_order);
CREATE INDEX idx_projects_technologies ON portfolio_projects USING gin(technologies);
CREATE INDEX idx_projects_created_at ON portfolio_projects(created_at DESC);

-- Vector index for RAG (IVFFlat for production)
CREATE INDEX idx_projects_content_embedding ON portfolio_projects
USING ivfflat (content_embedding vector_cosine_ops)
WITH (lists = 100);

-- Full-text search index
CREATE INDEX idx_projects_search ON portfolio_projects
USING gin(to_tsvector('english', title || ' ' || overview || ' ' || array_to_string(technologies, ' ')));

-- Production-specific triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_portfolio_projects_updated_at
    BEFORE UPDATE ON portfolio_projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

#### comments
User-generated feedback with enhanced spam detection and IP tracking.

```sql
CREATE TABLE comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES portfolio_projects(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  ip_address INET NOT NULL,
  user_agent TEXT,
  referrer TEXT,
  is_approved BOOLEAN DEFAULT false,
  is_spam BOOLEAN DEFAULT false,
  spam_score FLOAT DEFAULT 0.0,
  admin_reply TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT content_not_empty CHECK (length(trim(content)) > 0),
  CONSTRAINT content_length CHECK (length(content) <= 2000),
  CONSTRAINT spam_score_range CHECK (spam_score >= 0.0 AND spam_score <= 1.0)
);

-- Performance indexes
CREATE INDEX idx_comments_project_id ON comments(project_id);
CREATE INDEX idx_comments_approved ON comments(is_approved) WHERE is_approved = true;
CREATE INDEX idx_comments_created_at ON comments(created_at DESC);
CREATE INDEX idx_comments_ip_address ON comments(ip_address);
CREATE INDEX idx_comments_spam ON comments(is_spam) WHERE is_spam = true;

-- Spam detection index
CREATE INDEX idx_comments_spam_score ON comments(spam_score) WHERE spam_score > 0.5;

-- Trigger for automatic spam detection
CREATE OR REPLACE FUNCTION detect_spam()
RETURNS TRIGGER AS $$
BEGIN
    -- Simple spam detection heuristics
    NEW.spam_score :=
        CASE
            WHEN length(NEW.content) < 10 THEN 0.8
            WHEN NEW.content ~* '[<>]{2,}' THEN 0.9
            WHEN NEW.content ~* '(http|www|\.com|\.org)' AND length(NEW.content) < 50 THEN 0.7
            ELSE 0.1
        END;

    NEW.is_spam := NEW.spam_score > 0.7;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER detect_comment_spam
    BEFORE INSERT ON comments
    FOR EACH ROW EXECUTE FUNCTION detect_spam();
```

#### admin_users
Administrative users with enhanced security and session management.

```sql
CREATE TABLE admin_users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMPTZ,
  login_count INTEGER DEFAULT 0,
  failed_login_attempts INTEGER DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT email_valid CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  CONSTRAINT name_not_empty CHECK (length(trim(name)) > 0)
);

-- Security indexes
CREATE UNIQUE INDEX idx_admin_users_email ON admin_users(email);
CREATE INDEX idx_admin_users_active ON admin_users(is_active) WHERE is_active = true;
CREATE INDEX idx_admin_users_locked ON admin_users(locked_until) WHERE locked_until IS NOT NULL;

-- Security triggers
CREATE OR REPLACE FUNCTION update_login_info()
RETURNS TRIGGER AS $$
BEGIN
    NEW.login_count := COALESCE(OLD.login_count, 0) + 1;
    NEW.last_login := NOW();
    NEW.failed_login_attempts := 0;
    NEW.locked_until := NULL;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_admin_login
    BEFORE UPDATE ON admin_users
    FOR EACH ROW EXECUTE FUNCTION update_login_info();
```

#### media_assets
Enhanced file storage with S3 optimization and CDN support.

```sql
CREATE TYPE media_file_type AS ENUM ('image', 'video', 'document');

CREATE TABLE media_assets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES portfolio_projects(id) ON DELETE CASCADE,
  file_url TEXT NOT NULL,
  file_type media_file_type NOT NULL,
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL CHECK (file_size > 0),
  mime_type TEXT NOT NULL,
  s3_key TEXT NOT NULL UNIQUE,
  s3_bucket TEXT NOT NULL,
  s3_region TEXT NOT NULL DEFAULT 'us-east-1',
  cdn_url TEXT, -- CloudFront URL
  width INTEGER,
  height INTEGER,
  duration_seconds INTEGER, -- For videos
  thumbnail_url TEXT, -- Generated thumbnails
  optimized BOOLEAN DEFAULT false, -- Optimization status
  created_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT s3_key_format CHECK (s3_key ~* '^[a-zA-Z0-9/._-]+$'),
  CONSTRAINT mime_type_valid CHECK (mime_type ~* '^[a-zA-Z0-9/._-]+$')
);

-- Performance indexes
CREATE INDEX idx_media_assets_project_id ON media_assets(project_id);
CREATE INDEX idx_media_assets_file_type ON media_assets(file_type);
CREATE INDEX idx_media_assets_s3_key ON media_assets(s3_key);
CREATE INDEX idx_media_assets_optimized ON media_assets(optimized) WHERE optimized = false;

-- S3 lifecycle management trigger
CREATE OR REPLACE FUNCTION mark_for_optimization()
RETURNS TRIGGER AS $$
BEGIN
    -- Mark images for optimization
    IF NEW.file_type = 'image' AND NOT NEW.optimized THEN
        -- Queue for background optimization
        NOTIFY media_optimization_queue, NEW.id::text;
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER media_optimization_trigger
    AFTER INSERT ON media_assets
    FOR EACH ROW EXECUTE FUNCTION mark_for_optimization();
```

#### project_documents
AI training documents with enhanced content processing.

```sql
CREATE TABLE project_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES portfolio_projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  content_type TEXT DEFAULT 'text/plain',
  embedding VECTOR(1536) NOT NULL,
  source_url TEXT,
  file_size INTEGER,
  processing_status TEXT DEFAULT 'completed' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT title_not_empty CHECK (length(trim(title)) > 0),
  CONSTRAINT content_not_empty CHECK (length(trim(content)) > 0),
  CONSTRAINT file_size_positive CHECK (file_size IS NULL OR file_size > 0)
);

-- Performance indexes
CREATE INDEX idx_project_docs_project_id ON project_documents(project_id);
CREATE INDEX idx_project_docs_embedding ON project_documents
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

-- Full-text search on documents
CREATE INDEX idx_project_docs_search ON project_documents
USING gin(to_tsvector('english', title || ' ' || content));

-- Processing status index
CREATE INDEX idx_project_docs_status ON project_documents(processing_status)
WHERE processing_status != 'completed';
```

## Database Functions

### RAG and AI Integration

```sql
-- Enhanced similarity search with multiple embeddings
CREATE OR REPLACE FUNCTION similar_projects_enhanced(
  query_embedding VECTOR(1536),
  similarity_threshold FLOAT DEFAULT 0.7,
  match_count INT DEFAULT 5,
  exclude_project_id UUID DEFAULT NULL,
  category_filter TEXT DEFAULT NULL
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  overview TEXT,
  category TEXT,
  technologies TEXT[],
  similarity FLOAT,
  rank_score FLOAT -- Combined similarity and relevance score
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.title,
    p.overview,
    p.category,
    p.technologies,
    (1 - (p.content_embedding <=> query_embedding)) as similarity,
    (1 - (p.content_embedding <=> query_embedding)) *
    CASE
      WHEN p.category = category_filter THEN 1.2
      ELSE 1.0
    END as rank_score
  FROM portfolio_projects p
  WHERE
    p.is_published = true
    AND (exclude_project_id IS NULL OR p.id != exclude_project_id)
    AND (category_filter IS NULL OR p.category = category_filter)
    AND (p.content_embedding <=> query_embedding) < (1 - similarity_threshold)
  ORDER BY rank_score DESC, p.created_at DESC
  LIMIT match_count;
END;
$$ LANGUAGE plpgsql;

-- Document search with content filtering
CREATE OR REPLACE FUNCTION find_relevant_documents_enhanced(
  query_embedding VECTOR(1536),
  project_id UUID,
  similarity_threshold FLOAT DEFAULT 0.7,
  match_count INT DEFAULT 5,
  content_types TEXT[] DEFAULT ARRAY['text/plain', 'text/markdown']
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  content TEXT,
  content_type TEXT,
  similarity FLOAT,
  relevance_score FLOAT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id,
    d.title,
    d.content,
    d.content_type,
    (1 - (d.embedding <=> query_embedding)) as similarity,
    (1 - (d.embedding <=> query_embedding)) *
    CASE
      WHEN d.content_type = ANY(content_types) THEN 1.0
      ELSE 0.5
    END as relevance_score
  FROM project_documents d
  WHERE
    d.project_id = project_id
    AND d.processing_status = 'completed'
    AND d.content_type = ANY(content_types)
    AND (d.embedding <=> query_embedding) < (1 - similarity_threshold)
  ORDER BY relevance_score DESC, d.created_at DESC
  LIMIT match_count;
END;
$$ LANGUAGE plpgsql;

-- Content analysis and keyword extraction
CREATE OR REPLACE FUNCTION extract_keywords(content TEXT)
RETURNS TEXT[] AS $$
BEGIN
  RETURN ARRAY(
    SELECT regexp_split_to_array(word, ' ', 1)
    FROM (
      SELECT regexp_split_to_array(lower(content), '[^a-z0-9]+', 1) as words
    ) t
    WHERE length(word) > 3
    LIMIT 20
  );
END;
$$ LANGUAGE plpgsql;
```

### Search and Filtering

```sql
-- Enhanced full-text search with ranking
CREATE OR REPLACE FUNCTION search_projects_enhanced(
  search_query TEXT,
  category_filter TEXT DEFAULT NULL,
  technologies_filter TEXT[] DEFAULT NULL,
  limit_count INT DEFAULT 20,
  offset_count INT DEFAULT 0,
  sort_by TEXT DEFAULT 'relevance' -- 'relevance', 'date', 'title'
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  overview TEXT,
  category TEXT,
  technologies TEXT[],
  search_rank REAL,
  custom_rank REAL,
  combined_rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p.id,
    p.title,
    p.overview,
    p.category,
    p.technologies,
    ts_rank_cd(
      to_tsvector('english', p.title || ' ' || p.overview || ' ' || array_to_string(p.technologies, ' ')),
      plainto_tsquery('english', search_query)
    ) as search_rank,
    CASE
      WHEN sort_by = 'date' THEN EXTRACT(EPOCH FROM (NOW() - p.created_at)) / 86400
      WHEN sort_by = 'title' THEN p.title
      ELSE 1.0
    END as custom_rank,
    ts_rank_cd(
      to_tsvector('english', p.title || ' ' || p.overview || ' ' || array_to_string(p.technologies, ' ')),
      plainto_tsquery('english', search_query)
    ) *
    CASE
      WHEN sort_by = 'date' THEN 1.0 / (1 + EXTRACT(EPOCH FROM (NOW() - p.created_at)) / 86400)
      WHEN sort_by = 'title' THEN 1.0
      ELSE 1.0
    END as combined_rank
  FROM portfolio_projects p
  WHERE
    p.is_published = true
    AND (category_filter IS NULL OR p.category = category_filter)
    AND (technologies_filter IS NULL OR p.technologies && technologies_filter)
    AND to_tsvector('english', p.title || ' ' || p.overview || ' ' || array_to_string(p.technologies, ' '))
      @@ plainto_tsquery('english', search_query)
  ORDER BY
    CASE
      WHEN sort_by = 'relevance' THEN combined_rank DESC
      WHEN sort_by = 'date' THEN p.created_at DESC
      WHEN sort_by = 'title' THEN p.title ASC
      ELSE combined_rank DESC
    END
  LIMIT limit_count
  OFFSET offset_count;
END;
$$ LANGUAGE plpgsql;
```

### Performance Monitoring

```sql
-- Query performance monitoring
CREATE OR REPLACE FUNCTION log_slow_queries()
RETURNS TRIGGER AS $$
BEGIN
    IF EXTRACT(EPOCH FROM (NOW() - statement_timestamp())) > 1.0 THEN
        INSERT INTO query_logs (query_text, execution_time, table_name)
        VALUES (current_query(), EXTRACT(EPOCH FROM (NOW() - statement_timestamp())), TG_TABLE_NAME);
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Usage statistics
CREATE OR REPLACE FUNCTION update_project_views(project_id UUID)
RETURNS VOID AS $$
BEGIN
    INSERT INTO project_analytics (project_id, view_count, last_viewed)
    VALUES (project_id, 1, NOW())
    ON CONFLICT (project_id)
    DO UPDATE SET
        view_count = project_analytics.view_count + 1,
        last_viewed = NOW();
END;
$$ LANGUAGE plpgsql;

-- Analytics table (if needed)
CREATE TABLE IF NOT EXISTS project_analytics (
    project_id UUID PRIMARY KEY REFERENCES portfolio_projects(id) ON DELETE CASCADE,
    view_count BIGINT DEFAULT 0,
    last_viewed TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_project_analytics_views ON project_analytics(view_count DESC);
CREATE INDEX idx_project_analytics_last_viewed ON project_analytics(last_viewed DESC);
```

## TypeScript Interfaces

```typescript
// Environment-specific database configuration
export interface DatabaseConfig {
  production: {
    host: string
    port: number
    database: string
    username: string
    password: string
    ssl: boolean
    maxConnections: number
  }
  development: {
    host: string
    port: number
    database: string
    username: string
    password: string
    ssl: boolean
    maxConnections: number
  }
}

// Enhanced database types
export interface Database {
  public: {
    Tables: {
      portfolio_projects: {
        Row: {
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
        Insert: Omit<PortfolioProject, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<PortfolioProject, 'id' | 'created_at'>>
      }
      comments: {
        Row: {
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
        Insert: Omit<Comment, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<Comment, 'id' | 'created_at'>>
      }
      admin_users: {
        Row: {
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
        Insert: Omit<AdminUser, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<AdminUser, 'id' | 'created_at'>>
      }
      media_assets: {
        Row: {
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
        Insert: Omit<MediaAsset, 'id' | 'created_at'>
        Update: Partial<Omit<MediaAsset, 'id' | 'created_at'>>
      }
      project_documents: {
        Row: {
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
        Insert: Omit<ProjectDocument, 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Omit<ProjectDocument, 'id' | 'created_at'>>
      }
      project_analytics: {
        Row: {
          project_id: string
          view_count: number
          last_viewed: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<ProjectAnalytics, 'created_at' | 'updated_at'>
        Update: Partial<Omit<ProjectAnalytics, 'project_id'>>
      }
    }
  }
}

// Enhanced interfaces with production features
export interface PortfolioProject extends Database['public']['Tables']['portfolio_projects']['Row'] {
  media_assets?: MediaAsset[]
  comments?: Comment[]
  documents?: ProjectDocument[]
  analytics?: ProjectAnalytics
}

export interface Comment extends Database['public']['Tables']['comments']['Row'] {}

export interface AdminUser extends Database['public']['Tables']['admin_users']['Row'] {}

export interface MediaAsset extends Database['public']['Tables']['media_assets']['Row'] {}

export interface ProjectDocument extends Database['public']['Tables']['project_documents']['Row'] {}

export interface ProjectAnalytics extends Database['public']['Tables']['project_analytics']['Row'] {}

// AI and search interfaces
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

// Environment configuration
export interface EnvironmentConfig {
  database: DatabaseConfig['production' | 'development']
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
    model: string
    embeddingModel: string
  }
  auth: {
    providers: ('google' | 'github')[]
    secret: string
    url: string
  }
}
```

## Migration Strategy

### Database Migration Scripts

#### Production Migration (RDS)
```sql
-- migrations/001_initial_schema.sql
-- Run this after RDS instance creation

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create tables in dependency order
CREATE TABLE admin_users ( ... );
CREATE TABLE portfolio_projects ( ... );
CREATE TABLE media_assets ( ... );
CREATE TABLE project_documents ( ... );
CREATE TABLE comments ( ... );
CREATE TABLE project_analytics ( ... );

-- Create indexes
CREATE INDEX CONCURRENTLY idx_projects_category ON portfolio_projects(category);
-- ... other indexes

-- Create functions
CREATE OR REPLACE FUNCTION similar_projects_enhanced( ... );
-- ... other functions
```

#### Development Migration (Docker)
```sql
-- scripts/init-db.sql
-- Runs automatically when Docker container starts

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS vector;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create tables
-- (Same schema as production)

-- Insert development data
INSERT INTO admin_users (email, name, is_active)
VALUES ('dev@example.com', 'Development Admin', true)
ON CONFLICT (email) DO NOTHING;
```

### Environment Management

#### Configuration Management
```typescript
// lib/config.ts
export const config = {
  development: {
    database: {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'portfolio_blog',
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'password',
      ssl: false,
      maxConnections: 10
    },
    storage: {
      provider: process.env.NODE_ENV === 'development' ? 'minio' : 'aws',
      region: process.env.AWS_REGION || 'us-east-1',
      bucket: process.env.AWS_S3_BUCKET || 'dev-portfolio-blog',
      endpoint: process.env.NODE_ENV === 'development'
        ? 'http://localhost:9000'
        : undefined
    }
  },
  production: {
    database: {
      host: process.env.RDS_HOST!,
      port: parseInt(process.env.RDS_PORT || '5432'),
      database: process.env.RDS_DATABASE!,
      username: process.env.RDS_USERNAME!,
      password: process.env.RDS_PASSWORD!,
      ssl: true,
      maxConnections: 20
    },
    storage: {
      provider: 'aws' as const,
      region: process.env.AWS_REGION!,
      bucket: process.env.AWS_S3_BUCKET!
    }
  }
}

export const isDevelopment = process.env.NODE_ENV === 'development'
export const isProduction = process.env.NODE_ENV === 'production'
export const currentConfig = isDevelopment ? config.development : config.production
```

## Performance Considerations

### Production Optimizations

1. **Connection Pooling**: Use connection pooling for RDS
2. **Read Replicas**: Consider read replicas for scaling
3. **Caching**: Implement Redis for session storage and caching
4. **CDN**: CloudFront for static assets and S3 content
5. **Monitoring**: CloudWatch for performance metrics

### Development Optimizations

1. **Local Caching**: Use in-memory caching for development
2. **Volume Persistence**: Persistent volumes for database data
3. **Hot Reloading**: Enable Next.js hot reloading in Docker
4. **Test Isolation**: Separate test database

### Scaling Strategy

1. **Vertical Scaling**: Upgrade RDS instance as needed
2. **Horizontal Scaling**: Use read replicas for read-heavy workloads
3. **CDN Optimization**: Configure CloudFront caching rules
4. **Database Optimization**: Regular maintenance and performance tuning

This updated data model provides production-ready PostgreSQL schema with AWS RDS optimizations while maintaining development parity through Docker containers.
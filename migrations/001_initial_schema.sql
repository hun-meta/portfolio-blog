-- Initial schema for Portfolio Blog
-- Supports PostgreSQL 15+ with pgvector extension

-- Enable required extensions (handled by migration script)
-- CREATE EXTENSION IF NOT EXISTS vector;
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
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
  CONSTRAINT admin_users_email_valid CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  CONSTRAINT admin_users_name_not_empty CHECK (length(trim(name)) > 0)
);

-- Create portfolio_projects table
CREATE TABLE IF NOT EXISTS portfolio_projects (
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
  CONSTRAINT portfolio_projects_title_not_empty CHECK (length(trim(title)) > 0),
  CONSTRAINT portfolio_projects_overview_not_empty CHECK (length(trim(overview)) > 0),
  CONSTRAINT portfolio_projects_sort_order_non_negative CHECK (sort_order >= 0)
);

-- Create media_assets table
CREATE TYPE IF NOT EXISTS media_file_type AS ENUM ('image', 'video', 'document');

CREATE TABLE IF NOT EXISTS media_assets (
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
  CONSTRAINT media_assets_s3_key_format CHECK (s3_key ~* '^[a-zA-Z0-9/._-]+$'),
  CONSTRAINT media_assets_mime_type_valid CHECK (mime_type ~* '^[a-zA-Z0-9/._-]+$')
);

-- Create project_documents table for AI training
CREATE TABLE IF NOT EXISTS project_documents (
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
  CONSTRAINT project_documents_title_not_empty CHECK (length(trim(title)) > 0),
  CONSTRAINT project_documents_content_not_empty CHECK (length(trim(content)) > 0),
  CONSTRAINT project_documents_file_size_positive CHECK (file_size IS NULL OR file_size > 0)
);

-- Create comments table with IP tracking
CREATE TABLE IF NOT EXISTS comments (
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
  CONSTRAINT comments_content_not_empty CHECK (length(trim(content)) > 0),
  CONSTRAINT comments_content_length CHECK (length(content) <= 2000),
  CONSTRAINT comments_spam_score_range CHECK (spam_score >= 0.0 AND spam_score <= 1.0)
);

-- Create indexes for performance
-- Portfolio projects indexes
CREATE INDEX IF NOT EXISTS idx_portfolio_projects_category ON portfolio_projects(category);
CREATE INDEX IF NOT EXISTS idx_portfolio_projects_published ON portfolio_projects(is_published) WHERE is_published = true;
CREATE INDEX IF NOT EXISTS idx_portfolio_projects_sort_order ON portfolio_projects(sort_order);
CREATE INDEX IF NOT EXISTS idx_portfolio_projects_technologies ON portfolio_projects USING gin(technologies);
CREATE INDEX IF NOT EXISTS idx_portfolio_projects_created_at ON portfolio_projects(created_at DESC);

-- Vector index for RAG (IVFFlat for production)
CREATE INDEX IF NOT EXISTS idx_portfolio_projects_content_embedding
ON portfolio_projects
USING ivfflat (content_embedding vector_cosine_ops)
WITH (lists = 100);

-- Full-text search index
CREATE INDEX IF NOT EXISTS idx_portfolio_projects_search
ON portfolio_projects
USING gin(to_tsvector('english', title || ' ' || overview || ' ' || array_to_string(technologies, ' ')));

-- Media assets indexes
CREATE INDEX IF NOT EXISTS idx_media_assets_project_id ON media_assets(project_id);
CREATE INDEX IF NOT EXISTS idx_media_assets_file_type ON media_assets(file_type);
CREATE INDEX IF NOT EXISTS idx_media_assets_s3_key ON media_assets(s3_key);
CREATE INDEX IF NOT EXISTS idx_media_assets_optimized ON media_assets(optimized) WHERE optimized = false;

-- Project documents indexes
CREATE INDEX IF NOT EXISTS idx_project_documents_project_id ON project_documents(project_id);
CREATE INDEX IF NOT EXISTS idx_project_documents_embedding
ON project_documents
USING ivfflat (embedding vector_cosine_ops)
WITH (lists = 100);

CREATE INDEX IF NOT EXISTS idx_project_documents_search
ON project_documents
USING gin(to_tsvector('english', title || ' ' || content));

CREATE INDEX IF NOT EXISTS idx_project_documents_status
ON project_documents(processing_status)
WHERE processing_status != 'completed';

-- Comments indexes
CREATE INDEX IF NOT EXISTS idx_comments_project_id ON comments(project_id);
CREATE INDEX IF NOT EXISTS idx_comments_approved ON comments(is_approved) WHERE is_approved = true;
CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_ip_address ON comments(ip_address);
CREATE INDEX IF NOT EXISTS idx_comments_spam ON comments(is_spam) WHERE is_spam = true;

-- Admin users indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_users_email ON admin_users(email);
CREATE INDEX IF NOT EXISTS idx_admin_users_active ON admin_users(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_admin_users_locked ON admin_users(locked_until) WHERE locked_until IS NOT NULL;

-- Create functions and triggers
-- Updated timestamp trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at triggers
CREATE TRIGGER update_portfolio_projects_updated_at
    BEFORE UPDATE ON portfolio_projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_admin_users_updated_at
    BEFORE UPDATE ON admin_users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_project_documents_updated_at
    BEFORE UPDATE ON project_documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_comments_updated_at
    BEFORE UPDATE ON comments
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Spam detection function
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

-- Apply spam detection trigger
CREATE TRIGGER detect_comment_spam
    BEFORE INSERT ON comments
    FOR EACH ROW EXECUTE FUNCTION detect_spam();

-- RAG and AI integration functions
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
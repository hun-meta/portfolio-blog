-- Update comments table structure for the new comment system

-- Drop existing comments table if it exists in the old format
DROP TABLE IF EXISTS comments CASCADE;

-- Create new comments table with updated structure
CREATE TABLE IF NOT EXISTS comments (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES portfolio_projects(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES comments(id) ON DELETE CASCADE,

  -- Author information
  author_name TEXT NOT NULL,
  author_email TEXT NOT NULL,
  author_website TEXT,

  -- Comment content
  content TEXT NOT NULL,

  -- Moderation
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'flagged')),
  flagged_by UUID REFERENCES admin_users(id),
  flag_reason TEXT,

  -- Thread management
  depth INTEGER DEFAULT 0,
  reply_count INTEGER DEFAULT 0,

  -- Metadata
  ip_address INET,
  user_agent TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Constraints
  CONSTRAINT comments_author_name_not_empty CHECK (length(trim(author_name)) > 0),
  CONSTRAINT comments_author_name_length CHECK (length(author_name) <= 100),
  CONSTRAINT comments_author_email_valid CHECK (author_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
  CONSTRAINT comments_content_not_empty CHECK (length(trim(content)) > 0),
  CONSTRAINT comments_content_length CHECK (length(content) <= 2000),
  CONSTRAINT comments_content_min_length CHECK (length(content) >= 3),
  CONSTRAINT comments_depth_non_negative CHECK (depth >= 0),
  CONSTRAINT comments_depth_max CHECK (depth <= 5),
  CONSTRAINT comments_reply_count_non_negative CHECK (reply_count >= 0),

  -- Prevent circular references in comment threads
  CONSTRAINT comments_no_self_reference CHECK (id != parent_id)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_comments_project_id ON comments(project_id);
CREATE INDEX IF NOT EXISTS idx_comments_parent_id ON comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_comments_status ON comments(status);
CREATE INDEX IF NOT EXISTS idx_comments_created_at ON comments(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_comments_author_email ON comments(author_email);
CREATE INDEX IF NOT EXISTS idx_comments_depth ON comments(depth);

-- Composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_comments_project_status ON comments(project_id, status) WHERE status = 'approved';
CREATE INDEX IF NOT EXISTS idx_comments_parent_created ON comments(parent_id, created_at ASC) WHERE parent_id IS NOT NULL;

-- Full-text search index for comment content
CREATE INDEX IF NOT EXISTS idx_comments_content_search
ON comments
USING gin(to_tsvector('english', content));

-- Create function to update reply count
CREATE OR REPLACE FUNCTION update_reply_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Update parent reply count
    IF NEW.parent_id IS NOT NULL THEN
      UPDATE comments
      SET reply_count = reply_count + 1, updated_at = NOW()
      WHERE id = NEW.parent_id;
    END IF;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    -- Update parent reply count
    IF OLD.parent_id IS NOT NULL THEN
      UPDATE comments
      SET reply_count = GREATEST(reply_count - 1, 0), updated_at = NOW()
      WHERE id = OLD.parent_id;
    END IF;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic reply count management
DROP TRIGGER IF EXISTS trigger_update_reply_count ON comments;
CREATE TRIGGER trigger_update_reply_count
AFTER INSERT OR DELETE ON comments
FOR EACH ROW
EXECUTE FUNCTION update_reply_count();

-- Create function to prevent replying to comments at maximum depth
CREATE OR REPLACE FUNCTION check_comment_depth()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.parent_id IS NOT NULL THEN
    DECLARE
      parent_depth INTEGER;
    BEGIN
      SELECT depth INTO parent_depth FROM comments WHERE id = NEW.parent_id;

      IF parent_depth >= 5 THEN
        RAISE EXCEPTION 'Maximum comment depth exceeded';
      END IF;

      NEW.depth = parent_depth + 1;
    END;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for depth validation
DROP TRIGGER IF EXISTS trigger_check_comment_depth ON comments;
CREATE TRIGGER trigger_check_comment_depth
BEFORE INSERT ON comments
FOR EACH ROW
EXECUTE FUNCTION check_comment_depth();

-- Create view for approved comments with project info
CREATE OR REPLACE VIEW approved_comments AS
SELECT
  c.*,
  p.title as project_title,
  p.slug as project_slug
FROM comments c
JOIN portfolio_projects p ON c.project_id = p.id
WHERE c.status = 'approved'
ORDER BY c.created_at ASC;

-- Create view for comment moderation
CREATE OR REPLACE VIEW moderation_queue AS
SELECT
  c.*,
  p.title as project_title,
  p.slug as project_slug,
  CASE
    WHEN c.status = 'pending' THEN 1
    WHEN c.status = 'flagged' THEN 2
    ELSE 3
  END as priority
FROM comments c
JOIN portfolio_projects p ON c.project_id = p.id
WHERE c.status IN ('pending', 'flagged')
ORDER BY priority ASC, c.created_at ASC;

-- Add RLS (Row Level Security) policies if needed for multi-tenant scenarios
-- ALTER TABLE comments ENABLE ROW LEVEL SECURITY;

-- Create policy for public read access to approved comments
-- CREATE POLICY "Public read access to approved comments" ON comments
--   FOR SELECT USING (status = 'approved');

-- Create policy for authenticated users to insert comments
-- CREATE POLICY "Users can insert comments" ON comments
--   FOR INSERT WITH CHECK (true);

-- Create analytics cache table for performance optimization
CREATE TABLE IF NOT EXISTS analytics_cache (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert initial comment statistics
INSERT INTO analytics_cache (key, value, created_at, updated_at)
VALUES
  ('total_comments', '0', NOW(), NOW()),
  ('pending_comments', '0', NOW(), NOW()),
  ('approved_comments', '0', NOW(), NOW()),
  ('rejected_comments', '0', NOW(), NOW()),
  ('flagged_comments', '0', NOW(), NOW())
ON CONFLICT (key) DO NOTHING;
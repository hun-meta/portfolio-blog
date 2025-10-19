import { query, queryOne, transaction } from '@/lib/db'
import { Comment, CommentStatus } from '@/types'

export class CommentModel {
  /**
   * Create a new comment
   */
  static async createComment(commentData: {
    project_id: string
    author_name: string
    author_email: string
    content: string
    parent_id?: string | null
  }): Promise<Comment> {
    // Validate comment data
    this.validateComment(commentData)

    // If parent_id is provided, validate parent exists
    if (commentData.parent_id) {
      const parent = await this.getCommentById(commentData.parent_id)
      if (!parent) {
        throw new Error('Parent comment not found')
      }
    }

    // Calculate depth based on parent
    let depth = 0
    if (commentData.parent_id) {
      const parent = await this.getCommentById(commentData.parent_id)
      depth = parent ? parent.depth + 1 : 0

      // Limit nesting depth to prevent infinite nesting
      if (depth > 5) {
        throw new Error('Maximum comment depth exceeded')
      }
    }

    const result = await queryOne<Comment>(
      `INSERT INTO comments (
        project_id, author_name, author_email, content, parent_id,
        status, depth, created_at, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
      RETURNING *`,
      [
        commentData.project_id,
        commentData.author_name,
        commentData.author_email,
        commentData.content,
        commentData.parent_id || null,
        'pending',
        depth
      ]
    )

    if (!result) {
      throw new Error('Failed to create comment')
    }

    return result
  }

  /**
   * Get comments for a project (approved only for public view)
   */
  static async getCommentsByProject(
    projectId: string,
    limit?: number,
    offset?: number
  ): Promise<Comment[]> {
    let queryText = `
      SELECT
        c.*,
        COUNT(fc.id) as reply_count,
        (SELECT COUNT(*) FROM comments WHERE parent_id = c.id AND status = 'approved') as approved_reply_count
      FROM comments c
      LEFT JOIN comments fc ON c.id = fc.parent_id
      WHERE c.project_id = $1 AND c.status = 'approved'
      GROUP BY c.id
      ORDER BY c.created_at ASC
    `

    const params: any[] = [projectId]

    if (limit !== undefined) {
      queryText += ` LIMIT $${params.length + 1}`
      params.push(limit)
    }

    if (offset !== undefined) {
      queryText += ` OFFSET $${params.length + 1}`
      params.push(offset)
    }

    return query<Comment>(queryText, params)
  }

  /**
   * Get a comment by ID
   */
  static async getCommentById(commentId: string): Promise<Comment | null> {
    return queryOne<Comment>(
      'SELECT * FROM comments WHERE id = $1',
      [commentId]
    )
  }

  /**
   * Get replies for a comment
   */
  static async getReplies(parentId: string): Promise<Comment[]> {
    return query<Comment>(
      `SELECT
        c.*,
        COUNT(fc.id) as reply_count
      FROM comments c
      LEFT JOIN comments fc ON c.id = fc.parent_id
      WHERE c.parent_id = $1 AND c.status = 'approved'
      GROUP BY c.id
      ORDER BY c.created_at ASC`,
      [parentId]
    )
  }

  /**
   * Update comment status
   */
  static async updateCommentStatus(
    commentId: string,
    status: CommentStatus
  ): Promise<Comment> {
    const result = await queryOne<Comment>(
      `UPDATE comments
       SET status = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [status, commentId]
    )

    if (!result) {
      throw new Error('Comment not found')
    }

    return result
  }

  /**
   * Delete a comment (and all its replies)
   */
  static async deleteComment(commentId: string): Promise<void> {
    // First delete all replies recursively
    await this.deleteCommentReplies(commentId)

    // Then delete the comment itself
    const result = await query(
      'DELETE FROM comments WHERE id = $1',
      [commentId]
    )

    if (result.rowCount === 0) {
      throw new Error('Comment not found')
    }
  }

  /**
   * Recursively delete comment replies
   */
  private static async deleteCommentReplies(parentId: string): Promise<void> {
    const replies = await query<Comment>(
      'SELECT id FROM comments WHERE parent_id = $1',
      [parentId]
    )

    for (const reply of replies) {
      await this.deleteCommentReplies(reply.id)
      await query('DELETE FROM comments WHERE id = $1', [reply.id])
    }
  }

  /**
   * Get pending comments for moderation
   */
  static async getPendingComments(): Promise<Comment[]> {
    return query<Comment>(
      `SELECT
        c.*,
        p.title as project_title
      FROM comments c
      JOIN portfolio_projects p ON c.project_id = p.id
      WHERE c.status = 'pending'
      ORDER BY c.created_at ASC`
    )
  }

  /**
   * Get flagged comments for moderation
   */
  static async getFlaggedComments(): Promise<Comment[]> {
    return query<Comment>(
      `SELECT
        c.*,
        p.title as project_title
      FROM comments c
      JOIN portfolio_projects p ON c.project_id = p.id
      WHERE c.status = 'flagged'
      ORDER BY c.created_at ASC`
    )
  }

  /**
   * Get all comments for admin (including non-approved)
   */
  static async getAllComments(
    projectId?: string,
    status?: CommentStatus,
    limit = 50,
    offset = 0
  ): Promise<Comment[]> {
    let queryText = `
      SELECT
        c.*,
        p.title as project_title
      FROM comments c
      JOIN portfolio_projects p ON c.project_id = p.id
      WHERE 1=1
    `
    const params: any[] = []

    if (projectId) {
      queryText += ` AND c.project_id = $${params.length + 1}`
      params.push(projectId)
    }

    if (status) {
      queryText += ` AND c.status = $${params.length + 1}`
      params.push(status)
    }

    queryText += ` ORDER BY c.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`
    params.push(limit, offset)

    return query<Comment>(queryText, params)
  }

  /**
   * Get comment statistics for a project
   */
  static async getCommentStats(projectId: string): Promise<{
    total_comments: number
    approved_comments: number
    pending_comments: number
    rejected_comments: number
    flagged_comments: number
  }> {
    const result = await queryOne<{
      total_comments: number
      approved_comments: number
      pending_comments: number
      rejected_comments: number
      flagged_comments: number
    }>(
      `SELECT
        COUNT(*) as total_comments,
        COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_comments,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_comments,
        COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_comments,
        COUNT(CASE WHEN status = 'flagged' THEN 1 END) as flagged_comments
      FROM comments
      WHERE project_id = $1`,
      [projectId]
    )

    return result || {
      total_comments: 0,
      approved_comments: 0,
      pending_comments: 0,
      rejected_comments: 0,
      flagged_comments: 0
    }
  }

  /**
   * Flag a comment for moderation
   */
  static async flagComment(commentId: string): Promise<Comment> {
    return this.updateCommentStatus(commentId, 'flagged')
  }

  /**
   * Approve a comment
   */
  static async approveComment(commentId: string): Promise<Comment> {
    return this.updateCommentStatus(commentId, 'approved')
  }

  /**
   * Reject a comment
   */
  static async rejectComment(commentId: string): Promise<Comment> {
    return this.updateCommentStatus(commentId, 'rejected')
  }

  /**
   * Search comments
   */
  static async searchComments(
    searchTerm: string,
    projectId?: string,
    status?: CommentStatus,
    limit = 20
  ): Promise<Comment[]> {
    let queryText = `
      SELECT
        c.*,
        p.title as project_title
      FROM comments c
      JOIN portfolio_projects p ON c.project_id = p.id
      WHERE (c.content ILIKE $1 OR c.author_name ILIKE $1 OR c.author_email ILIKE $1)
    `
    const params: any[] = [`%${searchTerm}%`]

    if (projectId) {
      queryText += ` AND c.project_id = $${params.length + 1}`
      params.push(projectId)
    }

    if (status) {
      queryText += ` AND c.status = $${params.length + 1}`
      params.push(status)
    }

    queryText += ` ORDER BY c.created_at DESC LIMIT $${params.length + 1}`
    params.push(limit)

    return query<Comment>(queryText, params)
  }

  /**
   * Get recent comments across all projects
   */
  static async getRecentComments(limit = 10): Promise<Comment[]> {
    return query<Comment>(
      `SELECT
        c.*,
        p.title as project_title
      FROM comments c
      JOIN portfolio_projects p ON c.project_id = p.id
      WHERE c.status = 'approved'
      ORDER BY c.created_at DESC
      LIMIT $1`,
      [limit]
    )
  }

  /**
   * Get comment count by status for admin dashboard
   */
  static async getCommentCountByStatus(): Promise<Record<CommentStatus, number>> {
    const result = await query(
      `SELECT status, COUNT(*) as count
       FROM comments
       GROUP BY status`
    )

    const counts: Record<string, number> = {
      approved: 0,
      pending: 0,
      rejected: 0,
      flagged: 0
    }

    result.forEach(row => {
      if (row.status in counts) {
        counts[row.status] = parseInt(row.count)
      }
    })

    return counts as Record<CommentStatus, number>
  }

  /**
   * Validate comment data
   */
  static validateComment(commentData: {
    author_name: string
    author_email: string
    content: string
    parent_id?: string | null
  }): void {
    if (!commentData.author_name || commentData.author_name.trim().length === 0) {
      throw new Error('Author name is required')
    }

    if (commentData.author_name.length > 100) {
      throw new Error('Author name must be less than 100 characters')
    }

    if (!commentData.author_email || commentData.author_email.trim().length === 0) {
      throw new Error('Email is required')
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(commentData.author_email)) {
      throw new Error('Valid email is required')
    }

    if (!commentData.content || commentData.content.trim().length === 0) {
      throw new Error('Comment content is required')
    }

    if (commentData.content.length > 2000) {
      throw new Error('Comment content must be less than 2000 characters')
    }

    if (commentData.content.trim().length < 3) {
      throw new Error('Comment content must be at least 3 characters')
    }
  }

  /**
   * Bulk update comment status
   */
  static async bulkUpdateStatus(
    commentIds: string[],
    status: CommentStatus
  ): Promise<Comment[]> {
    if (commentIds.length === 0) {
      return []
    }

    const placeholders = commentIds.map((_, index) => `$${index + 2}`).join(', ')

    return query<Comment>(
      `UPDATE comments
       SET status = $1, updated_at = NOW()
       WHERE id IN (${placeholders})
       RETURNING *`,
      [status, ...commentIds]
    )
  }

  /**
   * Bulk delete comments
   */
  static async bulkDelete(commentIds: string[]): Promise<void> {
    if (commentIds.length === 0) {
      return
    }

    // Delete all replies first
    for (const commentId of commentIds) {
      await this.deleteCommentReplies(commentId)
    }

    // Delete the comments
    const placeholders = commentIds.map((_, index) => `$${index + 1}`).join(', ')
    await query(
      `DELETE FROM comments WHERE id IN (${placeholders})`,
      commentIds
    )
  }

  /**
   * Get comment thread (comment with all nested replies)
   */
  static async getCommentThread(
    commentId: string,
    maxDepth = 5
  ): Promise<Comment[]> {
    const result = await query<Comment>(
      `WITH RECURSIVE comment_thread AS (
        SELECT *, 0 as level
        FROM comments
        WHERE id = $1

        UNION ALL

        SELECT c.*, ct.level + 1
        FROM comments c
        JOIN comment_thread ct ON c.parent_id = ct.id
        WHERE ct.level < $2
      )
      SELECT * FROM comment_thread
      ORDER BY created_at ASC`,
      [commentId, maxDepth]
    )

    return result
  }
}
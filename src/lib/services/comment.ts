import { CommentModel } from '@/lib/models/comment'
import { Comment, CommentStatus } from '@/types'

export class CommentService {
  /**
   * Create a new comment with validation and spam detection
   */
  static async createComment(commentData: {
    project_id: string
    author_name: string
    author_email: string
    content: string
    parent_id?: string | null
  }): Promise<Comment> {
    try {
      // Validate comment data
      CommentModel.validateComment(commentData)

      // Sanitize content
      const sanitizedContent = this.sanitizeContent(commentData.content)

      // Check for spam
      if (this.isSpam(sanitizedContent, commentData.author_name, commentData.author_email)) {
        throw new Error('Comment appears to be spam')
      }

      // Validate parent comment if this is a reply
      if (commentData.parent_id) {
        const parentComment = await CommentModel.getCommentById(commentData.parent_id)
        if (!parentComment) {
          throw new Error('Parent comment not found')
        }
        if (parentComment.status !== 'approved') {
          throw new Error('Cannot reply to unapproved comment')
        }
      }

      // Create the comment with sanitized content
      const comment = await CommentModel.createComment({
        ...commentData,
        content: sanitizedContent
      })

      return comment
    } catch (error) {
      console.error('Failed to create comment:', error)
      throw new Error(`Failed to create comment: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Get approved comments for a project (public view)
   */
  static async getCommentsForProject(
    projectId: string,
    limit?: number,
    offset?: number
  ): Promise<Comment[]> {
    try {
      const comments = await CommentModel.getCommentsByProject(projectId, limit, offset)
      return this.formatComments(comments)
    } catch (error) {
      console.error('Failed to retrieve comments:', error)
      throw new Error('Failed to retrieve comments')
    }
  }

  /**
   * Get a comment with its replies
   */
  static async getCommentWithReplies(commentId: string): Promise<{
    comment: Comment
    replies: Comment[]
  } | null> {
    try {
      const comment = await CommentModel.getCommentById(commentId)
      if (!comment) {
        return null
      }

      const replies = await CommentModel.getReplies(commentId)
      return {
        comment: this.formatComment(comment),
        replies: this.formatComments(replies)
      }
    } catch (error) {
      console.error('Failed to retrieve comment with replies:', error)
      throw new Error('Failed to retrieve comment')
    }
  }

  /**
   * Approve a comment
   */
  static async approveComment(commentId: string): Promise<Comment> {
    try {
      return await CommentModel.approveComment(commentId)
    } catch (error) {
      console.error('Failed to approve comment:', error)
      throw new Error('Failed to approve comment')
    }
  }

  /**
   * Reject a comment
   */
  static async rejectComment(commentId: string): Promise<Comment> {
    try {
      return await CommentModel.rejectComment(commentId)
    } catch (error) {
      console.error('Failed to reject comment:', error)
      throw new Error('Failed to reject comment')
    }
  }

  /**
   * Flag a comment for moderation
   */
  static async flagComment(commentId: string): Promise<Comment> {
    try {
      return await CommentModel.flagComment(commentId)
    } catch (error) {
      console.error('Failed to flag comment:', error)
      throw new Error('Failed to flag comment')
    }
  }

  /**
   * Delete a comment (and its replies)
   */
  static async deleteComment(commentId: string): Promise<void> {
    try {
      await CommentModel.deleteComment(commentId)
    } catch (error) {
      console.error('Failed to delete comment:', error)
      throw new Error('Failed to delete comment')
    }
  }

  /**
   * Get pending comments for moderation
   */
  static async getPendingComments(): Promise<Comment[]> {
    try {
      const comments = await CommentModel.getPendingComments()
      return this.formatComments(comments)
    } catch (error) {
      console.error('Failed to retrieve pending comments:', error)
      throw new Error('Failed to retrieve pending comments')
    }
  }

  /**
   * Get flagged comments for moderation
   */
  static async getFlaggedComments(): Promise<Comment[]> {
    try {
      const comments = await CommentModel.getFlaggedComments()
      return this.formatComments(comments)
    } catch (error) {
      console.error('Failed to retrieve flagged comments:', error)
      throw new Error('Failed to retrieve flagged comments')
    }
  }

  /**
   * Get all comments for admin
   */
  static async getAllComments(
    projectId?: string,
    status?: CommentStatus,
    limit = 50,
    offset = 0
  ): Promise<Comment[]> {
    try {
      const comments = await CommentModel.getAllComments(projectId, status, limit, offset)
      return this.formatComments(comments)
    } catch (error) {
      console.error('Failed to retrieve all comments:', error)
      throw new Error('Failed to retrieve comments')
    }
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
    try {
      return await CommentModel.getCommentStats(projectId)
    } catch (error) {
      console.error('Failed to retrieve comment stats:', error)
      throw new Error('Failed to retrieve comment statistics')
    }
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
    try {
      const comments = await CommentModel.searchComments(searchTerm, projectId, status, limit)
      return this.formatComments(comments)
    } catch (error) {
      console.error('Failed to search comments:', error)
      throw new Error('Failed to search comments')
    }
  }

  /**
   * Bulk approve comments
   */
  static async bulkApprove(commentIds: string[]): Promise<Comment[]> {
    try {
      return await CommentModel.bulkUpdateStatus(commentIds, 'approved')
    } catch (error) {
      console.error('Failed to bulk approve comments:', error)
      throw new Error('Failed to approve comments')
    }
  }

  /**
   * Bulk reject comments
   */
  static async bulkReject(commentIds: string[]): Promise<Comment[]> {
    try {
      return await CommentModel.bulkUpdateStatus(commentIds, 'rejected')
    } catch (error) {
      console.error('Failed to bulk reject comments:', error)
      throw new Error('Failed to reject comments')
    }
  }

  /**
   * Bulk delete comments
   */
  static async bulkDelete(commentIds: string[]): Promise<void> {
    try {
      await CommentModel.bulkDelete(commentIds)
    } catch (error) {
      console.error('Failed to bulk delete comments:', error)
      throw new Error('Failed to delete comments')
    }
  }

  /**
   * Get recent comments across all projects
   */
  static async getRecentComments(limit = 10): Promise<Comment[]> {
    try {
      const comments = await CommentModel.getRecentComments(limit)
      return this.formatComments(comments)
    } catch (error) {
      console.error('Failed to retrieve recent comments:', error)
      throw new Error('Failed to retrieve recent comments')
    }
  }

  /**
   * Get comment thread with nested replies
   */
  static async getCommentThread(commentId: string): Promise<Comment[]> {
    try {
      const comments = await CommentModel.getCommentThread(commentId)
      return this.formatComments(comments)
    } catch (error) {
      console.error('Failed to retrieve comment thread:', error)
      throw new Error('Failed to retrieve comment thread')
    }
  }

  /**
   * Sanitize comment content to prevent XSS and malicious content
   */
  static sanitizeContent(content: string): string {
    if (!content) return ''

    // Remove HTML tags
    let sanitized = content.replace(/<[^>]*>/g, '')

    // Remove excessive whitespace
    sanitized = sanitized.replace(/\s+/g, ' ').trim()

    // Convert URLs to plain text (for safety)
    sanitized = sanitized.replace(/https?:\/\/[^\s]+/g, '[URL]')

    // Remove potential malicious patterns
    const maliciousPatterns = [
      /javascript:/gi,
      /data:text\/html/gi,
      /vbscript:/gi,
      /onload=/gi,
      /onerror=/gi,
      /onclick=/gi,
      /onmouseover=/gi,
      /<script/gi,
      /<\/script>/gi,
      /<iframe/gi,
      /<\/iframe>/gi,
      /<object/gi,
      /<embed/gi,
      /<form/gi,
      /<input/gi,
      /<button/gi
    ]

    maliciousPatterns.forEach(pattern => {
      sanitized = sanitized.replace(pattern, '')
    })

    // Limit length
    if (sanitized.length > 2000) {
      sanitized = sanitized.substring(0, 2000)
    }

    return sanitized.trim()
  }

  /**
   * Basic spam detection
   */
  static isSpam(
    content: string,
    authorName: string,
    authorEmail: string
  ): boolean {
    const lowerContent = content.toLowerCase()
    const lowerName = authorName.toLowerCase()
    const lowerEmail = authorEmail.toLowerCase()

    // Check for common spam keywords
    const spamKeywords = [
      'viagra', 'cialis', 'levitra', 'pharmacy', 'medication',
      'casino', 'gambling', 'bet', 'poker', 'lottery',
      'loan', 'debt', 'credit', 'mortgage', 'insurance',
      'weight loss', 'diet', 'pills', 'supplement',
      'make money', 'work from home', 'earn money',
      'click here', 'buy now', 'free money', 'guarantee',
      'congratulations', 'winner', 'selected', 'prize'
    ]

    for (const keyword of spamKeywords) {
      if (lowerContent.includes(keyword)) {
        return true
      }
    }

    // Check for excessive links
    const linkCount = (content.match(/https?:\/\//g) || []).length
    if (linkCount > 2) {
      return true
    }

    // Check for excessive capitalization
    const uppercaseCount = (content.match(/[A-Z]/g) || []).length
    const totalChars = content.length
    if (totalChars > 0 && uppercaseCount / totalChars > 0.7) {
      return true
    }

    // Check for repetitive content
    const words = content.split(/\s+/)
    const uniqueWords = new Set(words)
    if (words.length > 5 && uniqueWords.size / words.length < 0.3) {
      return true
    }

    // Check for suspicious email domains
    const suspiciousDomains = [
      'tempmail', 'throwaway', 'disposable', 'temporary',
      '10minutemail', 'guerrillamail', 'mailinator',
      'yopmail', 'maildrop', 'mail2world'
    ]

    for (const domain of suspiciousDomains) {
      if (lowerEmail.includes(domain)) {
        return true
      }
    }

    // Check for numeric-only names
    if (/^\d+$/.test(lowerName)) {
      return true
    }

    // Check for extremely short content
    if (content.trim().length < 5) {
      return true
    }

    // Check for excessive punctuation
    const punctuationCount = (content.match(/[!?.,;:]/g) || []).length
    if (punctuationCount > content.length * 0.3) {
      return true
    }

    // Check for phone numbers (common in spam)
    if (/\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/.test(content)) {
      return true
    }

    return false
  }

  /**
   * Format comment for display
   */
  private static formatComment(comment: Comment): Comment {
    return {
      ...comment,
      content: this.formatContent(comment.content),
      author_name: this.escapeHtml(comment.author_name)
    }
  }

  /**
   * Format multiple comments
   */
  private static formatComments(comments: Comment[]): Comment[] {
    return comments.map(comment => this.formatComment(comment))
  }

  /**
   * Format comment content (basic markdown-like formatting)
   */
  private static formatContent(content: string): string {
    if (!content) return ''

    let formatted = content

    // Convert line breaks to <br>
    formatted = formatted.replace(/\n/g, '<br>')

    // Convert URLs to clickable links (simplified)
    formatted = formatted.replace(
      /\[URL\]/g,
      '<a href="#" rel="noopener noreferrer" class="text-blue-600 hover:underline">[Link]</a>'
    )

    return formatted
  }

  /**
   * Escape HTML to prevent XSS
   */
  private static escapeHtml(text: string): string {
    const div = document.createElement('div')
    div.textContent = text
    return div.innerHTML
  }

  /**
   * Get comment analytics for admin dashboard
   */
  static async getCommentAnalytics(): Promise<{
    totalComments: number
    commentsByStatus: Record<CommentStatus, number>
    recentActivity: Comment[]
    topProjects: Array<{
      project_id: string
      project_title: string
      comment_count: number
    }>
  }> {
    try {
      // Get comment counts by status
      const commentsByStatus = await CommentModel.getCommentCountByStatus()

      // Get total comments
      const totalComments = Object.values(commentsByStatus).reduce((sum, count) => sum + count, 0)

      // Get recent activity
      const recentActivity = await this.getRecentComments(10)

      // Get top projects by comment count
      const topProjectsResult = await CommentModel.getAllComments()
      const projectCounts: Record<string, { title: string; count: number }> = {}

      topProjectsResult.forEach(comment => {
        const projectId = comment.project_id
        const projectTitle = (comment as any).project_title || 'Unknown Project'

        if (!projectCounts[projectId]) {
          projectCounts[projectId] = { title: projectTitle, count: 0 }
        }
        projectCounts[projectId].count++
      })

      const topProjects = Object.entries(projectCounts)
        .map(([project_id, { title: project_title, count: comment_count }]) => ({
          project_id,
          project_title,
          comment_count
        }))
        .sort((a, b) => b.comment_count - a.comment_count)
        .slice(0, 10)

      return {
        totalComments,
        commentsByStatus,
        recentActivity,
        topProjects
      }
    } catch (error) {
      console.error('Failed to retrieve comment analytics:', error)
      throw new Error('Failed to retrieve comment analytics')
    }
  }
}
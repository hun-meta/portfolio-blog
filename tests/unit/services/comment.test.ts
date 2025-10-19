import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { CommentService } from '@/lib/services/comment'
import { CommentModel } from '@/lib/models/comment'
import { Comment } from '@/types'

// Mock CommentModel
vi.mock('@/lib/models/comment', () => ({
  CommentModel: {
    createComment: vi.fn(),
    getCommentsByProject: vi.fn(),
    getCommentById: vi.fn(),
    getReplies: vi.fn(),
    updateCommentStatus: vi.fn(),
    deleteComment: vi.fn(),
    getPendingComments: vi.fn(),
    getCommentStats: vi.fn(),
    flagComment: vi.fn(),
    validateComment: vi.fn(),
  },
}))

const mockCommentModel = vi.mocked(CommentModel)

describe('CommentService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('createComment', () => {
    it('should create a new comment successfully', async () => {
      const commentData = {
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Great project!',
        parent_id: null
      }

      const expectedComment: Comment = {
        id: 'comment-1',
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Great project!',
        parent_id: null,
        status: 'pending',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        reply_count: 0,
        depth: 0
      }

      mockCommentModel.validateComment.mockReturnValue(true)
      mockCommentModel.createComment.mockResolvedValue(expectedComment)

      const result = await CommentService.createComment(commentData)

      expect(mockCommentModel.validateComment).toHaveBeenCalledWith(commentData)
      expect(mockCommentModel.createComment).toHaveBeenCalledWith(commentData)
      expect(result).toEqual(expectedComment)
    })

    it('should validate comment data before creation', async () => {
      const invalidCommentData = {
        project_id: 'project-1',
        author_name: '', // Empty name
        author_email: 'invalid-email',
        content: '',
        parent_id: null
      }

      mockCommentModel.validateComment.mockImplementation(() => {
        throw new Error('Invalid comment data')
      })

      await expect(CommentService.createComment(invalidCommentData)).rejects.toThrow('Invalid comment data')
      expect(mockCommentModel.createComment).not.toHaveBeenCalled()
    })

    it('should handle creation errors gracefully', async () => {
      const commentData = {
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Great project!',
        parent_id: null
      }

      mockCommentModel.validateComment.mockReturnValue(true)
      mockCommentModel.createComment.mockRejectedValue(new Error('Database error'))

      await expect(CommentService.createComment(commentData)).rejects.toThrow('Failed to create comment')
    })

    it('should validate parent comment exists when creating reply', async () => {
      const replyData = {
        project_id: 'project-1',
        author_name: 'Jane Doe',
        author_email: 'jane@example.com',
        content: 'I agree!',
        parent_id: 'parent-comment-1'
      }

      mockCommentModel.validateComment.mockReturnValue(true)
      mockCommentModel.getCommentById.mockResolvedValue(null) // Parent doesn't exist

      await expect(CommentService.createComment(replyData)).rejects.toThrow('Parent comment not found')
      expect(mockCommentModel.getCommentById).toHaveBeenCalledWith('parent-comment-1')
    })
  })

  describe('getCommentsForProject', () => {
    it('should retrieve approved comments for a project', async () => {
      const mockComments: Comment[] = [
        {
          id: 'comment-1',
          project_id: 'project-1',
          author_name: 'John Doe',
          author_email: 'john@example.com',
          content: 'Great project!',
          parent_id: null,
          status: 'approved',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
          reply_count: 1,
          depth: 0
        }
      ]

      mockCommentModel.getCommentsByProject.mockResolvedValue(mockComments)

      const result = await CommentService.getCommentsForProject('project-1')

      expect(mockCommentModel.getCommentsByProject).toHaveBeenCalledWith('project-1', undefined, undefined)
      expect(result).toEqual(mockComments)
    })

    it('should support pagination', async () => {
      mockCommentModel.getCommentsByProject.mockResolvedValue([])

      await CommentService.getCommentsForProject('project-1', 10, 20)

      expect(mockCommentModel.getCommentsByProject).toHaveBeenCalledWith('project-1', 10, 20)
    })

    it('should handle errors gracefully', async () => {
      mockCommentModel.getCommentsByProject.mockRejectedValue(new Error('Database error'))

      await expect(CommentService.getCommentsForProject('project-1')).rejects.toThrow('Failed to retrieve comments')
    })
  })

  describe('getCommentWithReplies', () => {
    it('should retrieve comment with its replies', async () => {
      const mockComment: Comment = {
        id: 'comment-1',
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Great project!',
        parent_id: null,
        status: 'approved',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        reply_count: 1,
        depth: 0
      }

      const mockReplies: Comment[] = [
        {
          id: 'comment-2',
          project_id: 'project-1',
          author_name: 'Jane Doe',
          author_email: 'jane@example.com',
          content: 'I agree!',
          parent_id: 'comment-1',
          status: 'approved',
          created_at: '2024-01-01T01:00:00Z',
          updated_at: '2024-01-01T01:00:00Z',
          reply_count: 0,
          depth: 1
        }
      ]

      mockCommentModel.getCommentById.mockResolvedValue(mockComment)
      mockCommentModel.getReplies.mockResolvedValue(mockReplies)

      const result = await CommentService.getCommentWithReplies('comment-1')

      expect(mockCommentModel.getCommentById).toHaveBeenCalledWith('comment-1')
      expect(mockCommentModel.getReplies).toHaveBeenCalledWith('comment-1')
      expect(result.comment).toEqual(mockComment)
      expect(result.replies).toEqual(mockReplies)
    })

    it('should return null for non-existent comment', async () => {
      mockCommentModel.getCommentById.mockResolvedValue(null)

      const result = await CommentService.getCommentWithReplies('comment-999')

      expect(result).toBeNull()
      expect(mockCommentModel.getReplies).not.toHaveBeenCalled()
    })
  })

  describe('approveComment', () => {
    it('should approve a comment successfully', async () => {
      const approvedComment: Comment = {
        id: 'comment-1',
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Great project!',
        parent_id: null,
        status: 'approved',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T01:00:00Z',
        reply_count: 0,
        depth: 0
      }

      mockCommentModel.updateCommentStatus.mockResolvedValue(approvedComment)

      const result = await CommentService.approveComment('comment-1')

      expect(mockCommentModel.updateCommentStatus).toHaveBeenCalledWith('comment-1', 'approved')
      expect(result).toEqual(approvedComment)
    })

    it('should handle approval errors gracefully', async () => {
      mockCommentModel.updateCommentStatus.mockRejectedValue(new Error('Database error'))

      await expect(CommentService.approveComment('comment-1')).rejects.toThrow('Failed to approve comment')
    })
  })

  describe('rejectComment', () => {
    it('should reject a comment successfully', async () => {
      const rejectedComment: Comment = {
        id: 'comment-1',
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Spam content',
        parent_id: null,
        status: 'rejected',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T01:00:00Z',
        reply_count: 0,
        depth: 0
      }

      mockCommentModel.updateCommentStatus.mockResolvedValue(rejectedComment)

      const result = await CommentService.rejectComment('comment-1')

      expect(mockCommentModel.updateCommentStatus).toHaveBeenCalledWith('comment-1', 'rejected')
      expect(result).toEqual(rejectedComment)
    })
  })

  describe('flagComment', () => {
    it('should flag a comment successfully', async () => {
      const flaggedComment: Comment = {
        id: 'comment-1',
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Inappropriate content',
        parent_id: null,
        status: 'flagged',
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T01:00:00Z',
        reply_count: 0,
        depth: 0
      }

      mockCommentModel.flagComment.mockResolvedValue(flaggedComment)

      const result = await CommentService.flagComment('comment-1')

      expect(mockCommentModel.flagComment).toHaveBeenCalledWith('comment-1')
      expect(result).toEqual(flaggedComment)
    })
  })

  describe('deleteComment', () => {
    it('should delete a comment successfully', async () => {
      mockCommentModel.deleteComment.mockResolvedValue()

      await expect(CommentService.deleteComment('comment-1')).resolves.not.toThrow()

      expect(mockCommentModel.deleteComment).toHaveBeenCalledWith('comment-1')
    })

    it('should handle deletion errors gracefully', async () => {
      mockCommentModel.deleteComment.mockRejectedValue(new Error('Database error'))

      await expect(CommentService.deleteComment('comment-1')).rejects.toThrow('Failed to delete comment')
    })
  })

  describe('getPendingComments', () => {
    it('should retrieve pending comments for moderation', async () => {
      const mockPendingComments: Comment[] = [
        {
          id: 'comment-1',
          project_id: 'project-1',
          author_name: 'John Doe',
          author_email: 'john@example.com',
          content: 'Great project!',
          parent_id: null,
          status: 'pending',
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
          reply_count: 0,
          depth: 0
        }
      ]

      mockCommentModel.getPendingComments.mockResolvedValue(mockPendingComments)

      const result = await CommentService.getPendingComments()

      expect(mockCommentModel.getPendingComments).toHaveBeenCalled()
      expect(result).toEqual(mockPendingComments)
    })
  })

  describe('getCommentStats', () => {
    it('should retrieve comment statistics for a project', async () => {
      const mockStats = {
        total_comments: 10,
        approved_comments: 8,
        pending_comments: 1,
        rejected_comments: 1
      }

      mockCommentModel.getCommentStats.mockResolvedValue(mockStats)

      const result = await CommentService.getCommentStats('project-1')

      expect(mockCommentModel.getCommentStats).toHaveBeenCalledWith('project-1')
      expect(result).toEqual(mockStats)
    })
  })

  describe('sanitizeContent', () => {
    it('should sanitize HTML from content', () => {
      const contentWithHTML = '<script>alert("xss")</script> Nice comment! <b>Bold text</b>'
      const expectedContent = ' Nice comment! Bold text'

      const result = CommentService.sanitizeContent(contentWithHTML)

      expect(result).toBe(expectedContent)
    })

    it('should handle URLs in content', () => {
      const contentWithURL = 'Check out https://example.com for more info'
      const expectedContent = 'Check out https://example.com for more info'

      const result = CommentService.sanitizeContent(contentWithURL)

      expect(result).toBe(expectedContent)
    })

    it('should remove excessive whitespace', () => {
      const contentWithWhitespace = 'Great    project!\n\n\n   Very   nice work!'
      const expectedContent = 'Great project! Very nice work!'

      const result = CommentService.sanitizeContent(contentWithWhitespace)

      expect(result).toBe(expectedContent)
    })

    it('should handle empty content', () => {
      const result = CommentService.sanitizeContent('')

      expect(result).toBe('')
    })

    it('should handle null content', () => {
      const result = CommentService.sanitizeContent(null as any)

      expect(result).toBe('')
    })
  })

  describe('isSpam', () => {
    it('should detect obvious spam patterns', () => {
      const spamContent = 'Buy cheap viagra now!!! http://spam.com'
      const authorName = 'Spammer123'
      const authorEmail = 'spam@spam.com'

      const result = CommentService.isSpam(spamContent, authorName, authorEmail)

      expect(result).toBe(true)
    })

    it('should allow legitimate comments', () => {
      const legitimateContent = 'Great project! I really enjoyed working with React and TypeScript.'
      const authorName = 'John Doe'
      const authorEmail = 'john@example.com'

      const result = CommentService.isSpam(legitimateContent, authorName, authorEmail)

      expect(result).toBe(false)
    })

    it('should detect excessive links', () => {
      const contentWithManyLinks = 'Check out these links: http://link1.com http://link2.com http://link3.com http://link4.com'
      const authorName = 'User'
      const authorEmail = 'user@example.com'

      const result = CommentService.isSpam(contentWithManyLinks, authorName, authorEmail)

      expect(result).toBe(true)
    })

    it('should detect repetitive content', () => {
      const repetitiveContent = 'Great! Great! Great! Great! Great! Great! Great!'
      const authorName = 'User'
      const authorEmail = 'user@example.com'

      const result = CommentService.isSpam(repetitiveContent, authorName, authorEmail)

      expect(result).toBe(true)
    })

    it('should detect suspicious email domains', () => {
      const content = 'Nice project!'
      const authorName = 'User'
      const authorEmail = 'user@suspicious-temp-mail.com'

      const result = CommentService.isSpam(content, authorName, authorEmail)

      expect(result).toBe(true)
    })
  })
})
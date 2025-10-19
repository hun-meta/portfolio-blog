import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { setupServer } from 'msw/node'
import { rest } from 'msw'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import { CommentService } from '@/lib/services/comment'
import { CommentModel } from '@/lib/models/comment'
import { CommentStatus } from '@/types'

// Mock handlers
const handlers = [
  // Mock public comments API
  rest.get('/api/comments', (req, res, ctx) => {
    const projectId = req.url.searchParams.get('project_id')
    if (projectId === 'project-1') {
      return res(
        ctx.json({
          success: true,
          data: {
            comments: [
              {
                id: 'comment-1',
                project_id: 'project-1',
                author_name: 'John Doe',
                author_email: 'john@example.com',
                content: 'Great project!',
                parent_id: null,
                status: 'approved',
                created_at: '2024-01-01T12:00:00Z',
                updated_at: '2024-01-01T12:00:00Z',
                reply_count: 1,
                depth: 0
              },
              {
                id: 'comment-2',
                project_id: 'project-1',
                author_name: 'Jane Smith',
                author_email: 'jane@example.com',
                content: 'I agree with John!',
                parent_id: 'comment-1',
                status: 'approved',
                created_at: '2024-01-01T13:00:00Z',
                updated_at: '2024-01-01T13:00:00Z',
                reply_count: 0,
                depth: 1
              }
            ],
            stats: {
              total_comments: 2,
              approved_comments: 2,
              pending_comments: 0,
              rejected_comments: 0,
              flagged_comments: 0
            },
            pagination: {
              limit: 20,
              offset: 0,
              hasMore: false
            }
          }
        })
      )
    }
    return res(ctx.status(404))
  }),

  // Mock comment submission API
  rest.post('/api/comments', (req, res, ctx) => {
    return res(
      ctx.json({
        success: true,
        data: {
          comment: {
            id: 'comment-new',
            project_id: 'project-1',
            author_name: 'Test User',
            author_email: 'test@example.com',
            content: 'This is a test comment',
            parent_id: null,
            status: 'pending',
            created_at: '2024-01-01T14:00:00Z',
            updated_at: '2024-01-01T14:00:00Z',
            reply_count: 0,
            depth: 0
          },
          message: 'Comment submitted for moderation'
        }
      })
    )
  }),

  // Mock admin comments API
  rest.get('/api/admin/comments', (req, res, ctx) => {
    return res(
      ctx.json({
        success: true,
        data: {
          comments: [
            {
              id: 'comment-pending',
              project_id: 'project-1',
              author_name: 'Pending User',
              author_email: 'pending@example.com',
              content: 'This comment is pending moderation',
              parent_id: null,
              status: 'pending',
              created_at: '2024-01-01T15:00:00Z',
              updated_at: '2024-01-01T15:00:00Z',
              reply_count: 0,
              depth: 0,
              project_title: 'Test Project',
              project_slug: 'test-project'
            }
          ],
          analytics: {
            totalComments: 10,
            commentsByStatus: {
              approved: 8,
              pending: 1,
              rejected: 0,
              flagged: 1
            },
            recentActivity: [],
            topProjects: []
          },
          pagination: {
            limit: 50,
            offset: 0,
            hasMore: false
          }
        }
      })
    )
  }),

  // Mock comment moderation API
  rest.put('/api/admin/comments/comment-pending', (req, res, ctx) => {
    return res(
      ctx.json({
        success: true,
        data: {
          comment: {
            id: 'comment-pending',
            project_id: 'project-1',
            author_name: 'Pending User',
            author_email: 'pending@example.com',
            content: 'This comment is pending moderation',
            parent_id: null,
            status: 'approved',
            created_at: '2024-01-01T15:00:00Z',
            updated_at: '2024-01-01T15:30:00Z',
            reply_count: 0,
            depth: 0
          },
          message: 'Comment approved successfully'
        }
      })
    )
  })
]

const server = setupServer(...handlers)

describe('Comment Integration Tests', () => {
  beforeEach(() => {
    server.listen()
  })

  afterEach(() => {
    server.close()
  })

  describe('CommentService Integration', () => {
    it('should create a new comment successfully', async () => {
      const commentData = {
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Great project!',
        parent_id: null
      }

      // Mock CommentModel methods
      vi.mocked(CommentModel.validateComment).mockReturnValue(true)
      vi.mocked(CommentModel.createComment).mockResolvedValue({
        id: 'comment-1',
        ...commentData,
        status: 'pending',
        created_at: '2024-01-01T12:00:00Z',
        updated_at: '2024-01-01T12:00:00Z',
        reply_count: 0,
        depth: 0
      } as any)

      const comment = await CommentService.createComment(commentData)

      expect(CommentModel.validateComment).toHaveBeenCalledWith(commentData)
      expect(CommentModel.createComment).toHaveBeenCalledWith({
        ...commentData,
        content: commentData.content // Should be the same after sanitization
      })
      expect(comment.id).toBe('comment-1')
      expect(comment.status).toBe('pending')
    })

    it('should get comments for a project', async () => {
      const projectId = 'project-1'

      const comments = await CommentService.getCommentsForProject(projectId)

      expect(Array.isArray(comments)).toBe(true)
      expect(comments.length).toBeGreaterThan(0)
      expect(comments[0].project_id).toBe(projectId)
      expect(comments[0].status).toBe('approved')
    })

    it('should approve a comment successfully', async () => {
      const commentId = 'comment-1'

      vi.mocked(CommentModel.updateCommentStatus).mockResolvedValue({
        id: commentId,
        status: 'approved',
        updated_at: '2024-01-01T13:00:00Z'
      } as any)

      const comment = await CommentService.approveComment(commentId)

      expect(CommentModel.updateCommentStatus).toHaveBeenCalledWith(commentId, 'approved')
      expect(comment.status).toBe('approved')
    })

    it('should reject a comment successfully', async () => {
      const commentId = 'comment-1'

      vi.mocked(CommentModel.updateCommentStatus).mockResolvedValue({
        id: commentId,
        status: 'rejected',
        updated_at: '2024-01-01T13:00:00Z'
      } as any)

      const comment = await CommentService.rejectComment(commentId)

      expect(CommentModel.updateCommentStatus).toHaveBeenCalledWith(commentId, 'rejected')
      expect(comment.status).toBe('rejected')
    })

    it('should flag a comment for moderation', async () => {
      const commentId = 'comment-1'

      vi.mocked(CommentModel.flagComment).mockResolvedValue({
        id: commentId,
        status: 'flagged',
        updated_at: '2024-01-01T13:00:00Z'
      } as any)

      const comment = await CommentService.flagComment(commentId)

      expect(CommentModel.flagComment).toHaveBeenCalledWith(commentId)
      expect(comment.status).toBe('flagged')
    })

    it('should get pending comments for moderation', async () => {
      vi.mocked(CommentModel.getPendingComments).mockResolvedValue([
        {
          id: 'comment-pending',
          author_name: 'Pending User',
          content: 'Pending comment',
          status: 'pending',
          created_at: '2024-01-01T12:00:00Z',
          project_title: 'Test Project'
        } as any
      ])

      const comments = await CommentService.getPendingComments()

      expect(CommentModel.getPendingComments).toHaveBeenCalled()
      expect(comments).toHaveLength(1)
      expect(comments[0].status).toBe('pending')
    })

    it('should handle bulk operations', async () => {
      const commentIds = ['comment-1', 'comment-2']

      vi.mocked(CommentModel.bulkUpdateStatus).mockResolvedValue([
        {
          id: 'comment-1',
          status: 'approved'
        },
        {
          id: 'comment-2',
          status: 'approved'
        }
      ] as any)

      const approvedComments = await CommentService.bulkApprove(commentIds)

      expect(CommentModel.bulkUpdateStatus).toHaveBeenCalledWith(commentIds, 'approved')
      expect(approvedComments).toHaveLength(2)
      expect(approvedComments.every(c => c.status === 'approved')).toBe(true)
    })

    it('should detect spam comments', () => {
      const spamComment = {
        content: 'Buy cheap viagra now!!! http://spam.com',
        authorName: 'Spammer123',
        authorEmail: 'spam@spam.com'
      }

      const isSpam = CommentService.isSpam(
        spamComment.content,
        spamComment.authorName,
        spamComment.authorEmail
      )

      expect(isSpam).toBe(true)
    })

    it('should allow legitimate comments', () => {
      const legitimateComment = {
        content: 'Great project! I really enjoyed working with React and TypeScript.',
        authorName: 'John Doe',
        authorEmail: 'john@example.com'
      }

      const isSpam = CommentService.isSpam(
        legitimateComment.content,
        legitimateComment.authorName,
        legitimateComment.authorEmail
      )

      expect(isSpam).toBe(false)
    })

    it('should sanitize comment content', () => {
      const contentWithHTML = '<script>alert("xss")</script> Nice comment! <b>Bold text</b>'
      const expectedContent = ' Nice comment! Bold text'

      const sanitized = CommentService.sanitizeContent(contentWithHTML)

      expect(sanitized).toBe(expectedContent)
    })

    it('should handle comment reply creation', async () => {
      const replyData = {
        project_id: 'project-1',
        author_name: 'Jane Doe',
        author_email: 'jane@example.com',
        content: 'I agree with John!',
        parent_id: 'comment-1'
      }

      vi.mocked(CommentModel.validateComment).mockReturnValue(true)
      vi.mocked(CommentModel.getCommentById).mockResolvedValue({
        id: 'comment-1',
        status: 'approved',
        depth: 0
      } as any)
      vi.mocked(CommentModel.createComment).mockResolvedValue({
        id: 'comment-2',
        ...replyData,
        status: 'pending',
        depth: 1,
        created_at: '2024-01-01T13:00:00Z',
        updated_at: '2024-01-01T13:00:00Z',
        reply_count: 0
      } as any)

      const comment = await CommentService.createComment(replyData)

      expect(CommentModel.getCommentById).toHaveBeenCalledWith('comment-1')
      expect(CommentModel.createComment).toHaveBeenCalledWith({
        ...replyData,
        content: replyData.content
      })
      expect(comment.depth).toBe(1)
    })

    it('should prevent replying to unapproved comments', async () => {
      const replyData = {
        project_id: 'project-1',
        author_name: 'Jane Doe',
        author_email: 'jane@example.com',
        content: 'Reply to unapproved comment',
        parent_id: 'comment-unapproved'
      }

      vi.mocked(CommentModel.validateComment).mockReturnValue(true)
      vi.mocked(CommentModel.getCommentById).mockResolvedValue({
        id: 'comment-unapproved',
        status: 'pending', // Unapproved parent
        depth: 0
      } as any)

      await expect(CommentService.createComment(replyData)).rejects.toThrow(
        'Cannot reply to unapproved comment'
      )
    })
  })

  describe('Comment Statistics', () => {
    it('should get comment statistics for a project', async () => {
      const projectId = 'project-1'

      vi.mocked(CommentModel.getCommentStats).mockResolvedValue({
        total_comments: 10,
        approved_comments: 8,
        pending_comments: 1,
        rejected_comments: 0,
        flagged_comments: 1
      })

      const stats = await CommentService.getCommentStats(projectId)

      expect(CommentModel.getCommentStats).toHaveBeenCalledWith(projectId)
      expect(stats.total_comments).toBe(10)
      expect(stats.approved_comments).toBe(8)
      expect(stats.pending_comments).toBe(1)
    })

    it('should get comment analytics', async () => {
      vi.mocked(CommentModel.getCommentCountByStatus).mockResolvedValue({
        approved: 8,
        pending: 1,
        rejected: 0,
        flagged: 1
      })
      vi.mocked(CommentModel.getRecentComments).mockResolvedValue([
        {
          id: 'comment-recent',
          author_name: 'Recent User',
          content: 'Recent comment',
          status: 'approved',
          created_at: '2024-01-01T12:00:00Z'
        } as any
      ])

      const analytics = await CommentService.getCommentAnalytics()

      expect(analytics.totalComments).toBe(10)
      expect(analytics.commentsByStatus.approved).toBe(8)
      expect(analytics.recentActivity).toHaveLength(1)
    })
  })

  describe('Error Handling', () => {
    it('should handle comment creation errors gracefully', async () => {
      const commentData = {
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Test comment',
        parent_id: null
      }

      vi.mocked(CommentModel.validateComment).mockImplementation(() => {
        throw new Error('Validation failed')
      })

      await expect(CommentService.createComment(commentData)).rejects.toThrow(
        'Failed to create comment: Validation failed'
      )
    })

    it('should handle database errors gracefully', async () => {
      vi.mocked(CommentModel.getCommentsByProject).mockRejectedValue(
        new Error('Database connection failed')
      )

      await expect(CommentService.getCommentsForProject('project-1')).rejects.toThrow(
        'Failed to retrieve comments'
      )
    })
  })
})
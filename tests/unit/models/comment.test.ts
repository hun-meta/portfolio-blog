import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { CommentModel } from '@/lib/models/comment'
import { query, queryOne } from '@/lib/db'
import { Comment, CommentStatus } from '@/types'

// Mock database functions
vi.mock('@/lib/db', () => ({
  query: vi.fn(),
  queryOne: vi.fn(),
}))

const mockQuery = vi.mocked(query)
const mockQueryOne = vi.mocked(queryOne)

describe('CommentModel', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('createComment', () => {
    it('should create a new comment successfully', async () => {
      const newComment = {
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
        status: 'pending' as CommentStatus,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        reply_count: 0,
        depth: 0
      }

      mockQueryOne.mockResolvedValue(expectedComment)

      const result = await CommentModel.createComment(newComment)

      expect(mockQueryOne).toHaveBeenCalledWith(
        `INSERT INTO comments (
          project_id, author_name, author_email, content, parent_id,
          status, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
        RETURNING *`,
        [
          'project-1',
          'John Doe',
          'john@example.com',
          'Great project!',
          null,
          'pending'
        ]
      )

      expect(result).toEqual(expectedComment)
    })

    it('should create a reply comment successfully', async () => {
      const newComment = {
        project_id: 'project-1',
        author_name: 'Jane Doe',
        author_email: 'jane@example.com',
        content: 'I agree with John!',
        parent_id: 'comment-1'
      }

      const expectedComment: Comment = {
        id: 'comment-2',
        project_id: 'project-1',
        author_name: 'Jane Doe',
        author_email: 'jane@example.com',
        content: 'I agree with John!',
        parent_id: 'comment-1',
        status: 'pending' as CommentStatus,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        reply_count: 0,
        depth: 1
      }

      mockQueryOne.mockResolvedValue(expectedComment)

      const result = await CommentModel.createComment(newComment)

      expect(result.depth).toBe(1)
      expect(result.parent_id).toBe('comment-1')
    })

    it('should handle database errors gracefully', async () => {
      const newComment = {
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Great project!',
        parent_id: null
      }

      mockQueryOne.mockResolvedValue(null)

      await expect(CommentModel.createComment(newComment)).rejects.toThrow('Failed to create comment')
    })
  })

  describe('getCommentsByProject', () => {
    it('should retrieve approved comments for a project', async () => {
      const mockComments: Comment[] = [
        {
          id: 'comment-1',
          project_id: 'project-1',
          author_name: 'John Doe',
          author_email: 'john@example.com',
          content: 'Great project!',
          parent_id: null,
          status: 'approved' as CommentStatus,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
          reply_count: 1,
          depth: 0
        },
        {
          id: 'comment-2',
          project_id: 'project-1',
          author_name: 'Jane Doe',
          author_email: 'jane@example.com',
          content: 'I agree!',
          parent_id: 'comment-1',
          status: 'approved' as CommentStatus,
          created_at: '2024-01-01T01:00:00Z',
          updated_at: '2024-01-01T01:00:00Z',
          reply_count: 0,
          depth: 1
        }
      ]

      mockQuery.mockResolvedValue(mockComments)

      const result = await CommentModel.getCommentsByProject('project-1')

      expect(mockQuery).toHaveBeenCalledWith(
        `SELECT
          c.*,
          COUNT(fc.id) as reply_count,
          (SELECT COUNT(*) FROM comments WHERE parent_id = c.id AND status = 'approved') as approved_reply_count
        FROM comments c
        LEFT JOIN comments fc ON c.id = fc.parent_id
        WHERE c.project_id = $1 AND c.status = 'approved'
        GROUP BY c.id
        ORDER BY c.created_at ASC`,
        ['project-1']
      )

      expect(result).toHaveLength(2)
      expect(result[0].author_name).toBe('John Doe')
      expect(result[1].author_name).toBe('Jane Doe')
      expect(result[1].parent_id).toBe('comment-1')
    })

    it('should support pagination', async () => {
      mockQuery.mockResolvedValue([])

      await CommentModel.getCommentsByProject('project-1', 10, 20)

      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('LIMIT $2 OFFSET $3'),
        ['project-1', 10, 20]
      )
    })

    it('should return empty array for project with no comments', async () => {
      mockQuery.mockResolvedValue([])

      const result = await CommentModel.getCommentsByProject('project-999')

      expect(result).toEqual([])
    })
  })

  describe('getCommentById', () => {
    it('should retrieve a comment by ID', async () => {
      const mockComment: Comment = {
        id: 'comment-1',
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Great project!',
        parent_id: null,
        status: 'approved' as CommentStatus,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
        reply_count: 0,
        depth: 0
      }

      mockQueryOne.mockResolvedValue(mockComment)

      const result = await CommentModel.getCommentById('comment-1')

      expect(mockQueryOne).toHaveBeenCalledWith(
        'SELECT * FROM comments WHERE id = $1',
        ['comment-1']
      )

      expect(result).toEqual(mockComment)
    })

    it('should return null for non-existent comment', async () => {
      mockQueryOne.mockResolvedValue(null)

      const result = await CommentModel.getCommentById('comment-999')

      expect(result).toBeNull()
    })
  })

  describe('getReplies', () => {
    it('should retrieve replies for a comment', async () => {
      const mockReplies: Comment[] = [
        {
          id: 'comment-2',
          project_id: 'project-1',
          author_name: 'Jane Doe',
          author_email: 'jane@example.com',
          content: 'I agree!',
          parent_id: 'comment-1',
          status: 'approved' as CommentStatus,
          created_at: '2024-01-01T01:00:00Z',
          updated_at: '2024-01-01T01:00:00Z',
          reply_count: 0,
          depth: 1
        }
      ]

      mockQuery.mockResolvedValue(mockReplies)

      const result = await CommentModel.getReplies('comment-1')

      expect(mockQuery).toHaveBeenCalledWith(
        `SELECT
          c.*,
          COUNT(fc.id) as reply_count
        FROM comments c
        LEFT JOIN comments fc ON c.id = fc.parent_id
        WHERE c.parent_id = $1 AND c.status = 'approved'
        GROUP BY c.id
        ORDER BY c.created_at ASC`,
        ['comment-1']
      )

      expect(result).toHaveLength(1)
      expect(result[0].parent_id).toBe('comment-1')
    })

    it('should return empty array for comment with no replies', async () => {
      mockQuery.mockResolvedValue([])

      const result = await CommentModel.getReplies('comment-1')

      expect(result).toEqual([])
    })
  })

  describe('updateCommentStatus', () => {
    it('should approve a comment successfully', async () => {
      const updatedComment: Comment = {
        id: 'comment-1',
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Great project!',
        parent_id: null,
        status: 'approved' as CommentStatus,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T01:00:00Z',
        reply_count: 0,
        depth: 0
      }

      mockQueryOne.mockResolvedValue(updatedComment)

      const result = await CommentModel.updateCommentStatus('comment-1', 'approved')

      expect(mockQueryOne).toHaveBeenCalledWith(
        `UPDATE comments
         SET status = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        ['approved', 'comment-1']
      )

      expect(result.status).toBe('approved')
    })

    it('should reject a comment successfully', async () => {
      const updatedComment: Comment = {
        id: 'comment-1',
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Spam content',
        parent_id: null,
        status: 'rejected' as CommentStatus,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T01:00:00Z',
        reply_count: 0,
        depth: 0
      }

      mockQueryOne.mockResolvedValue(updatedComment)

      const result = await CommentModel.updateCommentStatus('comment-1', 'rejected')

      expect(result.status).toBe('rejected')
    })

    it('should handle non-existent comment', async () => {
      mockQueryOne.mockResolvedValue(null)

      await expect(CommentModel.updateCommentStatus('comment-999', 'approved')).rejects.toThrow('Comment not found')
    })
  })

  describe('deleteComment', () => {
    it('should delete a comment successfully', async () => {
      mockQuery.mockResolvedValue({ rowCount: 1 })

      await expect(CommentModel.deleteComment('comment-1')).resolves.not.toThrow()

      expect(mockQuery).toHaveBeenCalledWith(
        'DELETE FROM comments WHERE id = $1',
        ['comment-1']
      )
    })

    it('should handle non-existent comment deletion', async () => {
      mockQuery.mockResolvedValue({ rowCount: 0 })

      await expect(CommentModel.deleteComment('comment-999')).rejects.toThrow('Comment not found')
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
          status: 'pending' as CommentStatus,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
          reply_count: 0,
          depth: 0
        }
      ]

      mockQuery.mockResolvedValue(mockPendingComments)

      const result = await CommentModel.getPendingComments()

      expect(mockQuery).toHaveBeenCalledWith(
        `SELECT
          c.*,
          p.title as project_title
        FROM comments c
        JOIN portfolio_projects p ON c.project_id = p.id
        WHERE c.status = 'pending'
        ORDER BY c.created_at ASC`,
        []
      )

      expect(result).toHaveLength(1)
      expect(result[0].status).toBe('pending')
    })

    it('should return empty array when no pending comments', async () => {
      mockQuery.mockResolvedValue([])

      const result = await CommentModel.getPendingComments()

      expect(result).toEqual([])
    })
  })

  describe('getCommentStats', () => {
    it('should return comment statistics for a project', async () => {
      const mockStats = {
        total_comments: 10,
        approved_comments: 8,
        pending_comments: 1,
        rejected_comments: 1
      }

      mockQueryOne.mockResolvedValue(mockStats)

      const result = await CommentModel.getCommentStats('project-1')

      expect(mockQueryOne).toHaveBeenCalledWith(
        `SELECT
          COUNT(*) as total_comments,
          COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_comments,
          COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_comments,
          COUNT(CASE WHEN status = 'rejected' THEN 1 END) as rejected_comments
        FROM comments
        WHERE project_id = $1`,
        ['project-1']
      )

      expect(result.total_comments).toBe(10)
      expect(result.approved_comments).toBe(8)
    })

    it('should return zero stats for project with no comments', async () => {
      const mockStats = {
        total_comments: 0,
        approved_comments: 0,
        pending_comments: 0,
        rejected_comments: 0
      }

      mockQueryOne.mockResolvedValue(mockStats)

      const result = await CommentModel.getCommentStats('project-999')

      expect(result.total_comments).toBe(0)
    })
  })

  describe('flagComment', () => {
    it('should flag a comment successfully', async () => {
      const flaggedComment: Comment = {
        id: 'comment-1',
        project_id: 'project-1',
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'Great project!',
        parent_id: null,
        status: 'flagged' as CommentStatus,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T01:00:00Z',
        reply_count: 0,
        depth: 0
      }

      mockQueryOne.mockResolvedValue(flaggedComment)

      const result = await CommentModel.flagComment('comment-1')

      expect(mockQueryOne).toHaveBeenCalledWith(
        `UPDATE comments
         SET status = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        ['flagged', 'comment-1']
      )

      expect(result.status).toBe('flagged')
    })
  })

  describe('validateComment', () => {
    it('should validate a correct comment', () => {
      const comment = {
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'This is a valid comment!',
        parent_id: null
      }

      expect(() => CommentModel.validateComment(comment)).not.toThrow()
    })

    it('should throw error for missing author name', () => {
      const comment = {
        author_name: '',
        author_email: 'john@example.com',
        content: 'Valid content',
        parent_id: null
      }

      expect(() => CommentModel.validateComment(comment)).toThrow('Author name is required')
    })

    it('should throw error for invalid email', () => {
      const comment = {
        author_name: 'John Doe',
        author_email: 'invalid-email',
        content: 'Valid content',
        parent_id: null
      }

      expect(() => CommentModel.validateComment(comment)).toThrow('Valid email is required')
    })

    it('should throw error for empty content', () => {
      const comment = {
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: '',
        parent_id: null
      }

      expect(() => CommentModel.validateComment(comment)).toThrow('Comment content is required')
    })

    it('should throw error for content that is too long', () => {
      const comment = {
        author_name: 'John Doe',
        author_email: 'john@example.com',
        content: 'a'.repeat(2001), // Exceeds 2000 character limit
        parent_id: null
      }

      expect(() => CommentModel.validateComment(comment)).toThrow('Comment content must be less than 2000 characters')
    })

    it('should throw error for author name that is too long', () => {
      const comment = {
        author_name: 'a'.repeat(101), // Exceeds 100 character limit
        author_email: 'john@example.com',
        content: 'Valid content',
        parent_id: null
      }

      expect(() => CommentModel.validateComment(comment)).toThrow('Author name must be less than 100 characters')
    })
  })
})
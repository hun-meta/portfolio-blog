import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import userEvent from '@testing-library/user-event'
import CommentList from '@/components/comments/CommentList'
import CommentForm from '@/components/comments/CommentForm'
import CommentItem from '@/components/comments/CommentItem'
import CommentModeration from '@/components/comments/CommentModeration'
import { Comment, CommentStatus } from '@/types'

// Mock comment service
vi.mock('@/lib/services/comment', () => ({
  CommentService: {
    createComment: vi.fn(),
    getCommentsForProject: vi.fn(),
    flagComment: vi.fn(),
    isSpam: vi.fn().mockReturnValue(false),
    sanitizeContent: vi.fn((content) => content),
  },
}))

const mockCommentService = vi.mocked(await import('@/lib/services/comment')).CommentService

describe('Comment Components', () => {
  const mockProjectId = 'project-1'
  const mockComments: Comment[] = [
    {
      id: 'comment-1',
      project_id: mockProjectId,
      author_name: 'John Doe',
      author_email: 'john@example.com',
      content: 'Great project! Really enjoyed the implementation.',
      parent_id: null,
      status: 'approved' as CommentStatus,
      created_at: '2024-01-01T12:00:00Z',
      updated_at: '2024-01-01T12:00:00Z',
      reply_count: 1,
      depth: 0
    },
    {
      id: 'comment-2',
      project_id: mockProjectId,
      author_name: 'Jane Smith',
      author_email: 'jane@example.com',
      content: 'I agree with John! The attention to detail is impressive.',
      parent_id: 'comment-1',
      status: 'approved' as CommentStatus,
      created_at: '2024-01-01T13:00:00Z',
      updated_at: '2024-01-01T13:00:00Z',
      reply_count: 0,
      depth: 1
    }
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('CommentForm Component', () => {
    it('should render comment form correctly', () => {
      render(<CommentForm projectId={mockProjectId} onSubmit={vi.fn()} />)

      expect(screen.getByLabelText('Name')).toBeInTheDocument()
      expect(screen.getByLabelText('Email')).toBeInTheDocument()
      expect(screen.getByLabelText('Comment')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Submit Comment' })).toBeInTheDocument()
    })

    it('should validate form fields', async () => {
      const onSubmit = vi.fn()
      render(<CommentForm projectId={mockProjectId} onSubmit={onSubmit} />)

      const submitButton = screen.getByRole('button', { name: 'Submit Comment' })
      await userEvent.click(submitButton)

      // Should show validation errors
      expect(screen.getByText('Name is required')).toBeInTheDocument()
      expect(screen.getByText('Email is required')).toBeInTheDocument()
      expect(screen.getByText('Comment is required')).toBeInTheDocument()
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('should validate email format', async () => {
      const onSubmit = vi.fn()
      render(<CommentForm projectId={mockProjectId} onSubmit={onSubmit} />)

      await userEvent.type(screen.getByLabelText('Name'), 'John Doe')
      await userEvent.type(screen.getByLabelText('Email'), 'invalid-email')
      await userEvent.type(screen.getByLabelText('Comment'), 'Valid comment content')

      const submitButton = screen.getByRole('button', { name: 'Submit Comment' })
      await userEvent.click(submitButton)

      expect(screen.getByText('Please enter a valid email address')).toBeInTheDocument()
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('should submit form with valid data', async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined)
      render(<CommentForm projectId={mockProjectId} onSubmit={onSubmit} />)

      await userEvent.type(screen.getByLabelText('Name'), 'John Doe')
      await userEvent.type(screen.getByLabelText('Email'), 'john@example.com')
      await userEvent.type(screen.getByLabelText('Comment'), 'Great project!')

      const submitButton = screen.getByRole('button', { name: 'Submit Comment' })
      await userEvent.click(submitButton)

      await waitFor(() => {
        expect(onSubmit).toHaveBeenCalledWith({
          author_name: 'John Doe',
          author_email: 'john@example.com',
          content: 'Great project!',
          parent_id: null
        })
      })
    })

    it('should show loading state while submitting', async () => {
      const onSubmit = vi.fn(() => new Promise(resolve => setTimeout(resolve, 100)))
      render(<CommentForm projectId={mockProjectId} onSubmit={onSubmit} />)

      await userEvent.type(screen.getByLabelText('Name'), 'John Doe')
      await userEvent.type(screen.getByLabelText('Email'), 'john@example.com')
      await userEvent.type(screen.getByLabelText('Comment'), 'Great project!')

      const submitButton = screen.getByRole('button', { name: 'Submit Comment' })
      await userEvent.click(submitButton)

      expect(screen.getByText('Submitting...')).toBeInTheDocument()
      expect(submitButton).toBeDisabled()
    })

    it('should handle submission errors', async () => {
      const onSubmit = vi.fn().mockRejectedValue(new Error('Submission failed'))
      render(<CommentForm projectId={mockProjectId} onSubmit={onSubmit} />)

      await userEvent.type(screen.getByLabelText('Name'), 'John Doe')
      await userEvent.type(screen.getByLabelText('Email'), 'john@example.com')
      await userEvent.type(screen.getByLabelText('Comment'), 'Great project!')

      const submitButton = screen.getByRole('button', { name: 'Submit Comment' })
      await userEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByText('Failed to submit comment. Please try again.')).toBeInTheDocument()
      })
    })

    it('should clear form after successful submission', async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined)
      render(<CommentForm projectId={mockProjectId} onSubmit={onSubmit} />)

      await userEvent.type(screen.getByLabelText('Name'), 'John Doe')
      await userEvent.type(screen.getByLabelText('Email'), 'john@example.com')
      await userEvent.type(screen.getByLabelText('Comment'), 'Great project!')

      const submitButton = screen.getByRole('button', { name: 'Submit Comment' })
      await userEvent.click(submitButton)

      await waitFor(() => {
        expect(screen.getByLabelText('Name')).toHaveValue('')
        expect(screen.getByLabelText('Email')).toHaveValue('')
        expect(screen.getByLabelText('Comment')).toHaveValue('')
      })
    })

    it('should work as reply form with parent ID', () => {
      render(
        <CommentForm
          projectId={mockProjectId}
          onSubmit={vi.fn()}
          parentId="comment-1"
          isReply={true}
        />
      )

      expect(screen.getByText('Replying to comment')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument()
    })
  })

  describe('CommentItem Component', () => {
    it('should render comment correctly', () => {
      const comment = mockComments[0]
      render(<CommentItem comment={comment} />)

      expect(screen.getByText('John Doe')).toBeInTheDocument()
      expect(screen.getByText('Great project! Really enjoyed the implementation.')).toBeInTheDocument()
      expect(screen.getByText('January 1, 2024 at 12:00 PM')).toBeInTheDocument()
    })

    it('should show reply button for comments without replies', () => {
      const commentWithoutReplies = {
        ...mockComments[0],
        reply_count: 0
      }
      render(<CommentItem comment={commentWithoutReplies} onReply={vi.fn()} />)

      expect(screen.getByRole('button', { name: 'Reply' })).toBeInTheDocument()
    })

    it('should show show replies button for comments with replies', () => {
      render(<CommentItem comment={mockComments[0]} onReply={vi.fn()} />)

      expect(screen.getByRole('button', { name: 'Show 1 Reply' })).toBeInTheDocument()
    })

    it('should show replies when expanded', () => {
      render(<CommentItem comment={mockComments[0]} onReply={vi.fn()} />)

      const showRepliesButton = screen.getByRole('button', { name: 'Show 1 Reply' })
      fireEvent.click(showRepliesButton)

      expect(screen.getByText('Jane Smith')).toBeInTheDocument()
      expect(screen.getByText('I agree with John! The attention to detail is impressive.')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Hide Replies' })).toBeInTheDocument()
    })

    it('should call onReply when reply button is clicked', () => {
      const onReply = vi.fn()
      render(<CommentItem comment={mockComments[0]} onReply={onReply} />)

      const replyButton = screen.getByRole('button', { name: 'Reply' })
      fireEvent.click(replyButton)

      expect(onReply).toHaveBeenCalledWith('comment-1')
    })

    it('should show flag button for moderation', () => {
      render(<CommentItem comment={mockComments[0]} onFlag={vi.fn()} />)

      expect(screen.getByRole('button', { name: 'Report' })).toBeInTheDocument()
    })

    it('should handle flagging comments', () => {
      const onFlag = vi.fn()
      render(<CommentItem comment={mockComments[0]} onFlag={onFlag} />)

      const flagButton = screen.getByRole('button', { name: 'Report' })
      fireEvent.click(flagButton)

      expect(onFlag).toHaveBeenCalledWith('comment-1')
    })

    it('should show different styling for replies', () => {
      const replyComment = mockComments[1]
      render(<CommentItem comment={replyComment} />)

      const commentContainer = screen.getByTestId('comment-item')
      expect(commentContainer).toHaveClass('ml-8', 'border-l-2', 'border-gray-200')
    })

    it('should handle long content with truncation', () => {
      const longComment = {
        ...mockComments[0],
        content: 'This is a very long comment that should be truncated properly when displayed in the comment list to ensure the layout remains clean and readable. '.repeat(5)
      }
      render(<CommentItem comment={longComment} />)

      const content = screen.getByTestId('comment-content')
      expect(content).toHaveClass('line-clamp-3')
    })
  })

  describe('CommentList Component', () => {
    it('should render list of comments', () => {
      render(<CommentList projectId={mockProjectId} comments={mockComments} />)

      expect(screen.getByText('John Doe')).toBeInTheDocument()
      expect(screen.getByText('Jane Smith')).toBeInTheDocument()
      expect(screen.getByText('Great project! Really enjoyed the implementation.')).toBeInTheDocument()
    })

    it('should show empty state when no comments', () => {
      render(<CommentList projectId={mockProjectId} comments={[]} />)

      expect(screen.getByText('No comments yet')).toBeInTheDocument()
      expect(screen.getByText('Be the first to share your thoughts about this project.')).toBeInTheDocument()
    })

    it('should show loading state', () => {
      render(<CommentList projectId={mockProjectId} comments={[]} isLoading={true} />)

      expect(screen.getByText('Loading comments...')).toBeInTheDocument()
    })

    it('should show error state', () => {
      render(<CommentList projectId={mockProjectId} comments={[]} error="Failed to load comments" />)

      expect(screen.getByText('Failed to load comments')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Try Again' })).toBeInTheDocument()
    })

    it('should handle comment submission', async () => {
      const onCommentSubmit = vi.fn().mockResolvedValue(undefined)
      render(<CommentList projectId={mockProjectId} comments={mockComments} onCommentSubmit={onCommentSubmit} />)

      await userEvent.type(screen.getByLabelText('Name'), 'New User')
      await userEvent.type(screen.getByLabelText('Email'), 'user@example.com')
      await userEvent.type(screen.getByLabelText('Comment'), 'New comment!')

      const submitButton = screen.getByRole('button', { name: 'Submit Comment' })
      await userEvent.click(submitButton)

      await waitFor(() => {
        expect(onCommentSubmit).toHaveBeenCalledWith({
          author_name: 'New User',
          author_email: 'user@example.com',
          content: 'New comment!',
          parent_id: null
        })
      })
    })

    it('should handle reply submission', async () => {
      const onCommentSubmit = vi.fn().mockResolvedValue(undefined)
      render(<CommentList projectId={mockProjectId} comments={mockComments} onCommentSubmit={onCommentSubmit} />)

      // Click reply on first comment
      const replyButton = screen.getByRole('button', { name: 'Reply' })
      await userEvent.click(replyButton)

      // Fill reply form
      await userEvent.type(screen.getByLabelText('Name'), 'Replier')
      await userEvent.type(screen.getByLabelText('Email'), 'replier@example.com')
      await userEvent.type(screen.getByLabelText('Comment'), 'This is a reply!')

      const submitButton = screen.getByRole('button', { name: 'Submit Reply' })
      await userEvent.click(submitButton)

      await waitFor(() => {
        expect(onCommentSubmit).toHaveBeenCalledWith({
          author_name: 'Replier',
          author_email: 'replier@example.com',
          content: 'This is a reply!',
          parent_id: 'comment-1'
        })
      })
    })

    it('should show comment count', () => {
      render(<CommentList projectId={mockProjectId} comments={mockComments} />)

      expect(screen.getByText('2 Comments')).toBeInTheDocument()
    })

    it('should show singular comment count', () => {
      render(<CommentList projectId={mockProjectId} comments={[mockComments[0]]} />)

      expect(screen.getByText('1 Comment')).toBeInTheDocument()
    })

    it('should handle pagination', () => {
      const onLoadMore = vi.fn()
      render(
        <CommentList
          projectId={mockProjectId}
          comments={mockComments}
          hasMore={true}
          onLoadMore={onLoadMore}
        />
      )

      expect(screen.getByRole('button', { name: 'Load More Comments' })).toBeInTheDocument()
    })

    it('should load more comments when pagination button is clicked', () => {
      const onLoadMore = vi.fn()
      render(
        <CommentList
          projectId={mockProjectId}
          comments={mockComments}
          hasMore={true}
          onLoadMore={onLoadMore}
        />
      )

      const loadMoreButton = screen.getByRole('button', { name: 'Load More Comments' })
      fireEvent.click(loadMoreButton)

      expect(onLoadMore).toHaveBeenCalled()
    })
  })

  describe('CommentModeration Component', () => {
    const mockPendingComments: Comment[] = [
      {
        ...mockComments[0],
        status: 'pending' as CommentStatus,
      }
    ]

    it('should render pending comments for moderation', () => {
      render(<CommentModeration comments={mockPendingComments} />)

      expect(screen.getByText('Pending Comments')).toBeInTheDocument()
      expect(screen.getByText('John Doe')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Reject' })).toBeInTheDocument()
    })

    it('should show empty state when no pending comments', () => {
      render(<CommentModeration comments={[]} />)

      expect(screen.getByText('No pending comments')).toBeInTheDocument()
      expect(screen.getByText('All comments have been reviewed.')).toBeInTheDocument()
    })

    it('should handle comment approval', async () => {
      const onApprove = vi.fn()
      render(<CommentModeration comments={mockPendingComments} onApprove={onApprove} />)

      const approveButton = screen.getByRole('button', { name: 'Approve' })
      await userEvent.click(approveButton)

      await waitFor(() => {
        expect(onApprove).toHaveBeenCalledWith('comment-1')
      })
    })

    it('should handle comment rejection', async () => {
      const onReject = vi.fn()
      render(<CommentModeration comments={mockPendingComments} onReject={onReject} />)

      const rejectButton = screen.getByRole('button', { name: 'Reject' })
      await userEvent.click(rejectButton)

      await waitFor(() => {
        expect(onReject).toHaveBeenCalledWith('comment-1')
      })
    })

    it('should show confirmation dialog for rejection', async () => {
      const onReject = vi.fn()
      render(<CommentModeration comments={mockPendingComments} onReject={onReject} />)

      const rejectButton = screen.getByRole('button', { name: 'Reject' })
      await userEvent.click(rejectButton)

      await waitFor(() => {
        expect(screen.getByText('Are you sure you want to reject this comment?')).toBeInTheDocument()
        expect(screen.getByRole('button', { name: 'Confirm Reject' })).toBeInTheDocument()
      })

      const confirmButton = screen.getByRole('button', { name: 'Confirm Reject' })
      await userEvent.click(confirmButton)

      await waitFor(() => {
        expect(onReject).toHaveBeenCalledWith('comment-1')
      })
    })

    it('should allow bulk actions', () => {
      render(<CommentModeration comments={mockPendingComments} />)

      expect(screen.getByRole('checkbox', { name: 'Select all' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Approve Selected' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Reject Selected' })).toBeInTheDocument()
    })

    it('should handle bulk approval', async () => {
      const onBulkApprove = vi.fn()
      render(<CommentModeration comments={mockPendingComments} onBulkApprove={onBulkApprove} />)

      // Select comment
      const checkbox = screen.getByRole('checkbox', { name: 'Select comment' })
      await userEvent.click(checkbox)

      // Approve selected
      const bulkApproveButton = screen.getByRole('button', { name: 'Approve Selected' })
      await userEvent.click(bulkApproveButton)

      await waitFor(() => {
        expect(onBulkApprove).toHaveBeenCalledWith(['comment-1'])
      })
    })

    it('should filter comments by status', () => {
      const mixedComments = [
        { ...mockComments[0], status: 'pending' as CommentStatus },
        { ...mockComments[1], status: 'flagged' as CommentStatus }
      ]

      render(<CommentModeration comments={mixedComments} />)

      expect(screen.getByRole('tab', { name: 'Pending (1)' })).toBeInTheDocument()
      expect(screen.getByRole('tab', { name: 'Flagged (1)' })).toBeInTheDocument()
    })

    it('should show comment statistics', () => {
      render(<CommentModeration comments={mockPendingComments} />)

      expect(screen.getByText('Total Comments: 1')).toBeInTheDocument()
      expect(screen.getByText('Pending: 1')).toBeInTheDocument()
    })
  })
})
'use client'

import React, { useState, useEffect } from 'react'
import { Comment, CommentStatus } from '@/types'
import { CommentService } from '@/lib/services/comment'

interface CommentModerationProps {
  initialComments?: Comment[]
  onApprove?: (commentId: string) => Promise<void>
  onReject?: (commentId: string) => Promise<void>
  onBulkApprove?: (commentIds: string[]) => Promise<void>
  onBulkReject?: (commentIds: string[]) => Promise<void>
  className?: string
}

export default function CommentModeration({
  initialComments = [],
  onApprove,
  onReject,
  onBulkApprove,
  onBulkReject,
  className = ''
}: CommentModerationProps) {
  const [comments, setComments] = useState<Comment[]>(initialComments)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [selectedComments, setSelectedComments] = useState<Set<string>>(new Set())
  const [activeTab, setActiveTab] = useState<'pending' | 'flagged'>('pending')
  const [actionInProgress, setActionInProgress] = useState<Set<string>>(new Set())
  const [confirmReject, setConfirmReject] = useState<string | null>(null)

  useEffect(() => {
    loadComments()
  }, [activeTab])

  const loadComments = async () => {
    try {
      setLoading(true)
      setError(null)

      let loadedComments: Comment[] = []
      if (activeTab === 'pending') {
        loadedComments = await CommentService.getPendingComments()
      } else {
        loadedComments = await CommentService.getFlaggedComments()
      }

      setComments(loadedComments)
    } catch (err) {
      console.error('Failed to load comments:', err)
      setError('Failed to load comments')
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async (commentId: string) => {
    try {
      setActionInProgress(prev => new Set(prev).add(commentId))

      if (onApprove) {
        await onApprove(commentId)
      } else {
        await CommentService.approveComment(commentId)
      }

      // Remove from list after approval
      setComments(prev => prev.filter(c => c.id !== commentId))
      setSelectedComments(prev => {
        const newSet = new Set(prev)
        newSet.delete(commentId)
        return newSet
      })
    } catch (err) {
      console.error('Failed to approve comment:', err)
      setError('Failed to approve comment')
    } finally {
      setActionInProgress(prev => {
        const newSet = new Set(prev)
        newSet.delete(commentId)
        return newSet
      })
    }
  }

  const handleReject = async (commentId: string) => {
    try {
      setActionInProgress(prev => new Set(prev).add(commentId))

      if (onReject) {
        await onReject(commentId)
      } else {
        await CommentService.rejectComment(commentId)
      }

      // Remove from list after rejection
      setComments(prev => prev.filter(c => c.id !== commentId))
      setSelectedComments(prev => {
        const newSet = new Set(prev)
        newSet.delete(commentId)
        return newSet
      })
    } catch (err) {
      console.error('Failed to reject comment:', err)
      setError('Failed to reject comment')
    } finally {
      setActionInProgress(prev => {
        const newSet = new Set(prev)
        newSet.delete(commentId)
        return newSet
      })
      setConfirmReject(null)
    }
  }

  const handleBulkApprove = async () => {
    if (selectedComments.size === 0) return

    try {
      setLoading(true)

      const commentIds = Array.from(selectedComments)

      if (onBulkApprove) {
        await onBulkApprove(commentIds)
      } else {
        await CommentService.bulkApprove(commentIds)
      }

      // Remove approved comments from list
      setComments(prev => prev.filter(c => !selectedComments.has(c.id)))
      setSelectedComments(new Set())
    } catch (err) {
      console.error('Failed to bulk approve comments:', err)
      setError('Failed to approve comments')
    } finally {
      setLoading(false)
    }
  }

  const handleBulkReject = async () => {
    if (selectedComments.size === 0) return

    try {
      setLoading(true)

      const commentIds = Array.from(selectedComments)

      if (onBulkReject) {
        await onBulkReject(commentIds)
      } else {
        await CommentService.bulkReject(commentIds)
      }

      // Remove rejected comments from list
      setComments(prev => prev.filter(c => !selectedComments.has(c.id)))
      setSelectedComments(new Set())
    } catch (err) {
      console.error('Failed to bulk reject comments:', err)
      setError('Failed to reject comments')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectAll = () => {
    if (selectedComments.size === comments.length) {
      setSelectedComments(new Set())
    } else {
      setSelectedComments(new Set(comments.map(c => c.id)))
    }
  }

  const handleSelectComment = (commentId: string) => {
    setSelectedComments(prev => {
      const newSet = new Set(prev)
      if (newSet.has(commentId)) {
        newSet.delete(commentId)
      } else {
        newSet.add(commentId)
      }
      return newSet
    })
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusColor = (status: CommentStatus) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800'
      case 'flagged':
        return 'bg-red-100 text-red-800'
      case 'approved':
        return 'bg-green-100 text-green-800'
      case 'rejected':
        return 'bg-gray-100 text-gray-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const pendingCount = comments.filter(c => c.status === 'pending').length
  const flaggedCount = comments.filter(c => c.status === 'flagged').length

  return (
    <div className={`bg-white rounded-lg shadow border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">Comment Moderation</h2>
          <div className="flex items-center space-x-4">
            <div className="text-sm text-gray-500">
              Total: {comments.length} | Pending: {pendingCount} | Flagged: {flaggedCount}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8 px-6" aria-label="Tabs">
          <button
            onClick={() => setActiveTab('pending')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'pending'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Pending ({pendingCount})
          </button>
          <button
            onClick={() => setActiveTab('flagged')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'flagged'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
          >
            Flagged ({flaggedCount})
          </button>
        </nav>
      </div>

      {/* Bulk Actions */}
      {selectedComments.size > 0 && (
        <div className="px-6 py-3 bg-blue-50 border-b border-blue-200">
          <div className="flex items-center justify-between">
            <span className="text-sm text-blue-800">
              {selectedComments.size} comment{selectedComments.size !== 1 ? 's' : ''} selected
            </span>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleBulkApprove}
                disabled={loading}
                className="px-3 py-1 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md hover:bg-green-700 disabled:opacity-50"
              >
                Approve Selected
              </button>
              <button
                onClick={handleBulkReject}
                disabled={loading}
                className="px-3 py-1 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                Reject Selected
              </button>
              <button
                onClick={() => setSelectedComments(new Set())}
                className="px-3 py-1 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Clear Selection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comments List */}
      <div className="divide-y divide-gray-200">
        {loading && comments.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="inline-flex items-center justify-center w-8 h-8 border-2 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
            <p className="mt-4 text-gray-600">Loading comments...</p>
          </div>
        ) : error ? (
          <div className="px-6 py-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Error</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <button
              onClick={loadComments}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
            >
              Try Again
            </button>
          </div>
        ) : comments.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No {activeTab} comments
            </h3>
            <p className="text-gray-600">
              {activeTab === 'pending' ? 'All comments have been reviewed.' : 'No flagged comments.'}
            </p>
          </div>
        ) : (
          <>
            {/* Select All */}
            {comments.length > 1 && (
              <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
                <label className="flex items-center">
                  <input
                    type="checkbox"
                    checked={selectedComments.size === comments.length}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="ml-2 text-sm text-gray-700">Select all {comments.length} comments</span>
                </label>
              </div>
            )}

            {comments.map((comment) => (
              <div key={comment.id} className="px-6 py-4">
                <div className="flex items-start space-x-3">
                  {/* Checkbox */}
                  <input
                    type="checkbox"
                    checked={selectedComments.has(comment.id)}
                    onChange={() => handleSelectComment(comment.id)}
                    className="mt-1 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />

                  {/* Comment Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-3">
                        <h4 className="text-sm font-medium text-gray-900">
                          {comment.author_name}
                        </h4>
                        <span className="text-sm text-gray-500">
                          {comment.author_email}
                        </span>
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(comment.status)}`}>
                          {comment.status}
                        </span>
                      </div>
                      <span className="text-xs text-gray-500">
                        {formatDate(comment.created_at)}
                      </span>
                    </div>

                    {(comment as any).project_title && (
                      <p className="text-xs text-blue-600 mb-2">
                        Project: {(comment as any).project_title}
                      </p>
                    )}

                    <div className="text-sm text-gray-800 mb-3 line-clamp-3">
                      {comment.content}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleApprove(comment.id)}
                        disabled={actionInProgress.has(comment.id)}
                        className="inline-flex items-center px-3 py-1 text-xs font-medium text-white bg-green-600 border border-transparent rounded-md hover:bg-green-700 disabled:opacity-50"
                      >
                        {actionInProgress.has(comment.id) ? 'Approving...' : 'Approve'}
                      </button>
                      <button
                        onClick={() => setConfirmReject(comment.id)}
                        disabled={actionInProgress.has(comment.id)}
                        className="inline-flex items-center px-3 py-1 text-xs font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 disabled:opacity-50"
                      >
                        {actionInProgress.has(comment.id) ? 'Rejecting...' : 'Reject'}
                      </button>
                      <a
                        href={`/projects/${(comment as any).project_slug || comment.project_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-3 py-1 text-xs font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                      >
                        View Project
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </>
        )}
      </div>

      {/* Reject Confirmation Modal */}
      {confirmReject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Confirm Reject
            </h3>
            <p className="text-gray-600 mb-4">
              Are you sure you want to reject this comment? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setConfirmReject(null)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(confirmReject)}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
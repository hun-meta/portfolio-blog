'use client'

import React, { useState } from 'react'
import { Comment } from '@/types'

interface CommentItemProps {
  comment: Comment
  replies?: Comment[]
  onReply?: (commentId: string) => void
  onFlag?: (commentId: string) => void
  showProjectLink?: boolean
  projectTitle?: string
  projectSlug?: string
  depth?: number
  className?: string
}

export default function CommentItem({
  comment,
  replies = [],
  onReply,
  onFlag,
  showProjectLink = false,
  projectTitle,
  projectSlug,
  depth = 0,
  className = ''
}: CommentItemProps) {
  const [showReplies, setShowReplies] = useState(false)
  const [isFlagging, setIsFlagging] = useState(false)
  const [flagConfirm, setFlagConfirm] = useState(false)

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffTime = Math.abs(now.getTime() - date.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    if (diffDays === 0) {
      return date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    } else if (diffDays === 1) {
      return 'Yesterday at ' + date.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    } else if (diffDays < 7) {
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      })
    }
  }

  const handleFlag = async () => {
    if (!onFlag) return

    try {
      setIsFlagging(true)
      await onFlag(comment.id)
      setFlagConfirm(false)
    } catch (error) {
      console.error('Failed to flag comment:', error)
    } finally {
      setIsFlagging(false)
    }
  }

  const handleReply = () => {
    onReply?.(comment.id)
  }

  const toggleReplies = () => {
    setShowReplies(!showReplies)
  }

  const hasReplies = replies.length > 0
  const isReply = depth > 0

  return (
    <div
      data-testid="comment-item"
      className={`
        ${isReply ? 'ml-8 pl-4 border-l-2 border-gray-200' : ''}
        ${className}
      `}
    >
      <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-sm transition-shadow">
        {/* Comment Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-gray-600">
                {comment.author_name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-900">
                {comment.author_name}
              </h4>
              <p className="text-xs text-gray-500">
                {formatDate(comment.created_at)}
                {showProjectLink && projectTitle && projectSlug && (
                  <>
                    {' '}•{' '}
                    <a
                      href={`/projects/${projectSlug}`}
                      className="text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      {projectTitle}
                    </a>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Status Badge */}
          {comment.status === 'flagged' && (
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
              Flagged
            </span>
          )}
        </div>

        {/* Comment Content */}
        <div
          data-testid="comment-content"
          className="prose prose-sm max-w-none text-gray-800"
          dangerouslySetInnerHTML={{ __html: comment.content }}
        />

        {/* Comment Actions */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
          <div className="flex items-center space-x-4">
            {onReply && depth < 5 && (
              <button
                onClick={handleReply}
                className="inline-flex items-center text-sm text-blue-600 hover:text-blue-800 transition-colors"
              >
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
                </svg>
                Reply
              </button>
            )}

            {onFlag && (
              <button
                onClick={() => setFlagConfirm(true)}
                className="inline-flex items-center text-sm text-gray-500 hover:text-red-600 transition-colors"
                disabled={isFlagging}
              >
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 21v-4m0 0V5a2 2 0 012-2h6.5l1 1H21l-3 6 3 6h-8.5l-1-1H5a2 2 0 00-2 2zm9-13.5V9" />
                </svg>
                {isFlagging ? 'Reporting...' : 'Report'}
              </button>
            )}
          </div>

          {/* Reply Count */}
          {hasReplies && (
            <button
              onClick={toggleReplies}
              className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700 transition-colors"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              {showReplies ? 'Hide' : 'Show'} {comment.reply_count} {comment.reply_count === 1 ? 'Reply' : 'Replies'}
            </button>
          )}
        </div>

        {/* Flag Confirmation Modal */}
        {flagConfirm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Report Comment
              </h3>
              <p className="text-gray-600 mb-4">
                Are you sure you want to report this comment for moderation?
              </p>
              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setFlagConfirm(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                  disabled={isFlagging}
                >
                  Cancel
                </button>
                <button
                  onClick={handleFlag}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 disabled:opacity-50"
                  disabled={isFlagging}
                >
                  {isFlagging ? 'Reporting...' : 'Report Comment'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Replies */}
      {hasReplies && showReplies && (
        <div className="mt-4 space-y-4">
          {replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              replies={[]} // Nested replies are not shown in this simple implementation
              onReply={onReply}
              onFlag={onFlag}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}
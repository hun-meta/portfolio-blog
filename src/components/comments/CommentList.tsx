'use client'

import React, { useState, useEffect } from 'react'
import { Comment } from '@/types'
import CommentItem from './CommentItem'
import CommentForm from './CommentForm'
import { CommentService } from '@/lib/services/comment'

interface CommentListProps {
  projectId: string
  initialComments?: Comment[]
  onCommentSubmit?: (data: any) => Promise<void>
  isLoading?: boolean
  error?: string | null
  onLoadMore?: () => void
  hasMore?: boolean
  showProjectLinks?: boolean
  maxDepth?: number
  className?: string
}

export default function CommentList({
  projectId,
  initialComments = [],
  onCommentSubmit,
  isLoading = false,
  error = null,
  onLoadMore,
  hasMore = false,
  showProjectLinks = false,
  maxDepth = 5,
  className = ''
}: CommentListProps) {
  const [comments, setComments] = useState<Comment[]>(initialComments)
  const [loading, setLoading] = useState(isLoading)
  const [commentError, setCommentError] = useState<string | null>(error)
  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    setComments(initialComments)
  }, [initialComments])

  useEffect(() => {
    setLoading(isLoading)
  }, [isLoading])

  useEffect(() => {
    setCommentError(error)
  }, [error])

  // Group comments by parent_id to build thread structure
  const buildCommentThreads = (flatComments: Comment[]) => {
    const commentMap = new Map<string, Comment>()
    const topLevelComments: Comment[] = []

    // First pass: create map and find top-level comments
    flatComments.forEach(comment => {
      commentMap.set(comment.id, { ...comment, replies: [] })
    })

    // Second pass: build hierarchy
    flatComments.forEach(comment => {
      const commentWithReplies = commentMap.get(comment.id)!

      if (comment.parent_id) {
        const parent = commentMap.get(comment.parent_id)
        if (parent) {
          if (!parent.replies) parent.replies = []
          parent.replies.push(commentWithReplies)
        }
      } else {
        topLevelComments.push(commentWithReplies)
      }
    })

    return topLevelComments
  }

  const commentThreads = buildCommentThreads(comments)

  const handleCommentSubmit = async (data: any) => {
    try {
      setSubmitting(true)
      setCommentError(null)

      if (onCommentSubmit) {
        await onCommentSubmit(data)
      } else {
        // Default submission logic
        const newComment = await CommentService.createComment({
          ...data,
          project_id: projectId
        })

        // Only add to local state if it's approved (admin comments) or show pending state
        if (newComment.status === 'approved') {
          if (data.parent_id) {
            // Handle reply
            setComments(prev => {
              const updateCommentAndReplies = (comments: Comment[]): Comment[] => {
                return comments.map(comment => {
                  if (comment.id === data.parent_id) {
                    return {
                      ...comment,
                      reply_count: comment.reply_count + 1,
                      replies: [...(comment.replies || []), newComment]
                    }
                  }
                  if (comment.replies) {
                    return {
                      ...comment,
                      replies: updateCommentAndReplies(comment.replies)
                    }
                  }
                  return comment
                })
              }
              return updateCommentAndReplies(prev)
            })
          } else {
            // Handle top-level comment
            setComments(prev => [newComment, ...prev])
          }
        }
      }

      // Close reply form if open
      setReplyingTo(null)
    } catch (error) {
      console.error('Failed to submit comment:', error)
      setCommentError(
        error instanceof Error ? error.message : 'Failed to submit comment. Please try again.'
      )
    } finally {
      setSubmitting(false)
    }
  }

  const handleReply = (commentId: string) => {
    setReplyingTo(commentId === replyingTo ? null : commentId)
  }

  const handleFlag = async (commentId: string) => {
    try {
      await CommentService.flagComment(commentId)

      // Update local state to reflect flagged status
      setComments(prev => {
        const updateCommentStatus = (comments: Comment[]): Comment[] => {
          return comments.map(comment => {
            if (comment.id === commentId) {
              return { ...comment, status: 'flagged' }
            }
            if (comment.replies) {
              return {
                ...comment,
                replies: updateCommentStatus(comment.replies)
              }
            }
            return comment
          })
        }
        return updateCommentStatus(prev)
      })
    } catch (error) {
      console.error('Failed to flag comment:', error)
      setCommentError('Failed to report comment. Please try again.')
    }
  }

  const handleLoadMore = () => {
    if (onLoadMore && !loading) {
      onLoadMore()
    }
  }

  const totalCommentCount = comments.reduce((total, comment) => {
    return total + 1 + (comment.reply_count || 0)
  }, 0)

  if (loading && comments.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <div className="inline-flex items-center justify-center w-12 h-12 border-4 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="mt-4 text-gray-600">Loading comments...</p>
      </div>
    )
  }

  if (commentError && comments.length === 0) {
    return (
      <div className={`text-center py-12 ${className}`}>
        <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
          <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load comments</h3>
        <p className="text-gray-600 mb-4">{commentError}</p>
        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
        >
          Try Again
        </button>
      </div>
    )
  }

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Comment Form */}
      <CommentForm
        projectId={projectId}
        onSubmit={handleCommentSubmit}
        isReply={false}
      />

      {/* Error Display */}
      {commentError && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-800">{commentError}</p>
            </div>
          </div>
        </div>
      )}

      {/* Comments Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">
          {totalCommentCount === 0
            ? 'No comments yet'
            : totalCommentCount === 1
            ? '1 Comment'
            : `${totalCommentCount} Comments`
          }
        </h2>

        {hasMore && (
          <button
            onClick={handleLoadMore}
            disabled={loading}
            className="text-sm text-blue-600 hover:text-blue-800 transition-colors disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Load More Comments'}
          </button>
        )}
      </div>

      {/* Comments */}
      {commentThreads.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg border border-gray-200">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-200 rounded-full mb-4">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No comments yet</h3>
          <p className="text-gray-600">Be the first to share your thoughts about this project.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {commentThreads.map((comment) => (
            <div key={comment.id}>
              <CommentItem
                comment={comment}
                replies={comment.replies || []}
                onReply={handleReply}
                onFlag={handleFlag}
                showProjectLink={showProjectLinks}
                maxDepth={maxDepth}
              />

              {/* Reply Form */}
              {replyingTo === comment.id && (
                <div className="mt-4 ml-8">
                  <CommentForm
                    projectId={projectId}
                    onSubmit={handleCommentSubmit}
                    parentId={comment.id}
                    isReply={true}
                    onCancel={() => setReplyingTo(null)}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Loading More Indicator */}
      {loading && comments.length > 0 && (
        <div className="text-center py-4">
          <div className="inline-flex items-center justify-center w-8 h-8 border-2 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
        </div>
      )}

      {/* Guidelines */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="text-sm font-medium text-blue-900 mb-2">Comment Guidelines</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Be respectful and constructive in your feedback</li>
          <li>• Stay on topic and keep comments relevant to the project</li>
          <li>• No spam, self-promotion, or off-topic content</li>
          <li>• Comments are moderated before being published</li>
          <li>• Your email address will not be made public</li>
        </ul>
      </div>
    </div>
  )
}
'use client'

import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

// Validation schema
const commentSchema = z.object({
  author_name: z.string()
    .min(1, 'Name is required')
    .max(100, 'Name must be less than 100 characters'),
  author_email: z.string()
    .min(1, 'Email is required')
    .email('Please enter a valid email address'),
  content: z.string()
    .min(3, 'Comment must be at least 3 characters')
    .max(2000, 'Comment must be less than 2000 characters')
})

type CommentFormData = z.infer<typeof commentSchema>

interface CommentFormProps {
  projectId: string
  onSubmit: (data: CommentFormData & { parent_id?: string | null }) => Promise<void>
  parentId?: string | null
  isReply?: boolean
  onCancel?: () => void
  initialData?: Partial<CommentFormData>
  className?: string
}

export default function CommentForm({
  projectId,
  onSubmit,
  parentId = null,
  isReply = false,
  onCancel,
  initialData,
  className = ''
}: CommentFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isValid, isDirty },
    reset,
    watch
  } = useForm<CommentFormData>({
    resolver: zodResolver(commentSchema),
    defaultValues: {
      author_name: initialData?.author_name || '',
      author_email: initialData?.author_email || '',
      content: initialData?.content || ''
    },
    mode: 'onChange'
  })

  const watchedContent = watch('content')
  const contentLength = watchedContent?.length || 0

  const handleFormSubmit = async (data: CommentFormData) => {
    try {
      setIsSubmitting(true)
      setSubmitError(null)

      await onSubmit({
        ...data,
        parent_id: parentId
      })

      // Reset form on successful submission
      reset()
    } catch (error) {
      console.error('Failed to submit comment:', error)
      setSubmitError(
        error instanceof Error ? error.message : 'Failed to submit comment. Please try again.'
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = () => {
    reset()
    onCancel?.()
  }

  return (
    <div className={`bg-white rounded-lg border border-gray-200 p-6 ${className}`}>
      <h3 className={`text-lg font-semibold text-gray-900 mb-4 ${isReply ? 'text-base' : ''}`}>
        {isReply ? 'Replying to comment' : 'Leave a Comment'}
      </h3>

      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="author_name" className="block text-sm font-medium text-gray-700 mb-1">
              Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="author_name"
              {...register('author_name')}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.author_name ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Your name"
              disabled={isSubmitting}
            />
            {errors.author_name && (
              <p className="mt-1 text-sm text-red-600">{errors.author_name.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="author_email" className="block text-sm font-medium text-gray-700 mb-1">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              id="author_email"
              {...register('author_email')}
              className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                errors.author_email ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="your@email.com"
              disabled={isSubmitting}
            />
            {errors.author_email && (
              <p className="mt-1 text-sm text-red-600">{errors.author_email.message}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="content" className="block text-sm font-medium text-gray-700 mb-1">
            Comment <span className="text-red-500">*</span>
          </label>
          <textarea
            id="content"
            {...register('content')}
            rows={4}
            className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none ${
              errors.content ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Share your thoughts about this project..."
            disabled={isSubmitting}
          />
          <div className="mt-1 flex justify-between">
            {errors.content && (
              <p className="text-sm text-red-600">{errors.content.message}</p>
            )}
            <p className={`text-sm ${
              contentLength > 1900 ? 'text-red-600' : 'text-gray-500'
            }`}>
              {contentLength}/2000
            </p>
          </div>
        </div>

        {submitError && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <p className="text-sm text-red-600">{submitError}</p>
          </div>
        )}

        <div className="flex justify-end space-x-3">
          {isReply && onCancel && (
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              disabled={isSubmitting}
            >
              Cancel
            </button>
          )}

          <button
            type="submit"
            disabled={!isValid || !isDirty || isSubmitting}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {isReply ? 'Submitting Reply...' : 'Submitting...'}
              </span>
            ) : (
              <span>{isReply ? 'Submit Reply' : 'Submit Comment'}</span>
            )}
          </button>
        </div>
      </form>

      <div className="mt-4 pt-4 border-t border-gray-200">
        <p className="text-xs text-gray-500">
          <span className="font-medium">Comment Guidelines:</span> Be respectful and constructive.
          Comments are moderated before being published. Your email address will not be made public.
        </p>
      </div>
    </div>
  )
}
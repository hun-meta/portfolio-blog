'use client'

import React from 'react'

interface SuggestedQuestionsProps {
  questions: string[]
  onSelectQuestion: (question: string) => void
  isLoading?: boolean
  error?: string
  onRetry?: () => void
  className?: string
}

export default function SuggestedQuestions({
  questions,
  onSelectQuestion,
  isLoading = false,
  error,
  onRetry,
  className = ''
}: SuggestedQuestionsProps) {
  if (isLoading) {
    return (
      <div className={`space-y-3 ${className}`}>
        <div className="flex items-center space-x-2">
          <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm text-gray-600">Generating suggested questions...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className={`space-y-3 ${className}`}>
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-8 h-8 bg-red-100 rounded-full mb-2">
            <svg className="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-sm text-red-600 mb-2">Failed to load suggested questions</p>
          {onRetry && (
            <button
              onClick={onRetry}
              className="inline-flex items-center px-3 py-1 text-xs font-medium text-blue-600 bg-blue-50 rounded-full hover:bg-blue-100 transition-colors"
            >
              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Try Again
            </button>
          )}
        </div>
      </div>
    )
  }

  if (questions.length === 0) {
    return null
  }

  return (
    <div className={`space-y-3 ${className}`}>
      <p className="text-sm font-medium text-gray-700">Try asking about:</p>
      <div className="grid grid-cols-1 gap-2">
        {questions.map((question, index) => (
          <button
            key={index}
            onClick={() => onSelectQuestion(question)}
            className="text-left px-3 py-2 text-sm bg-gray-50 hover:bg-gray-100 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors group"
          >
            <span className="text-gray-700 group-hover:text-gray-900">{question}</span>
            <svg
              className="w-3 h-3 text-gray-400 group-hover:text-gray-600 ml-1 inline-block"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
            </svg>
          </button>
        ))}
      </div>
    </div>
  )
}
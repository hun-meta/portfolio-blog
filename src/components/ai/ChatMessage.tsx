'use client'

import React from 'react'
import { ChatMessage as ChatMessageType } from '@/types'

interface ChatMessageProps {
  message: ChatMessageType
  isTyping?: boolean
  className?: string
}

export default function ChatMessage({
  message,
  isTyping = false,
  className = ''
}: ChatMessageProps) {
  const isUser = message.role === 'user'
  const isAssistant = message.role === 'assistant'

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    if (date.toDateString() === today.toDateString()) {
      return 'Today'
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday'
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
      })
    }
  }

  const formatContent = (content: string) => {
    if (!content) return null

    // Handle code blocks
    const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g
    const inlineCodeRegex = /`([^`]+)`/g
    const boldRegex = /\*\*([^*]+)\*\*/g
    const italicRegex = /\*([^*]+)\*/g
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g

    let formattedContent = content
    const codeBlocks: Array<{ language: string; code: string; index: number }> = []
    let codeBlockIndex = 0

    // Extract code blocks
    formattedContent = formattedContent.replace(codeBlockRegex, (match, language, code) => {
      const index = codeBlockIndex++
      codeBlocks.push({ language: language || 'text', code: code.trim(), index })
      return `__CODE_BLOCK_${index}__`
    })

    // Handle inline formatting
    formattedContent = formattedContent
      .replace(linkRegex, '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-blue-600 hover:text-blue-800 underline">$1</a>')
      .replace(boldRegex, '<strong>$1</strong>')
      .replace(italicRegex, '<em>$1</em>')
      .replace(inlineCodeRegex, '<code class="bg-gray-100 px-1 py-0.5 rounded text-sm font-mono">$1</code>')

    // Handle line breaks
    formattedContent = formattedContent.replace(/\n/g, '<br />')

    // Reinsert code blocks
    codeBlocks.forEach(({ language, code, index }) => {
      const codeBlock = `
        <div class="bg-gray-900 rounded-lg p-4 my-2 overflow-x-auto">
          <div class="flex items-center justify-between mb-2">
            <span class="text-gray-400 text-sm font-mono">${language}</span>
            <button
              onclick="navigator.clipboard.writeText(\`${code.replace(/`/g, '\\`')}\`)"
              class="text-gray-400 hover:text-white transition-colors"
              title="Copy code"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </button>
          </div>
          <pre class="text-gray-100 text-sm font-mono overflow-x-auto"><code>${code}</code></pre>
        </div>
      `
      formattedContent = formattedContent.replace(`__CODE_BLOCK_${index}__`, codeBlock)
    })

    return formattedContent
  }

  const getAvatar = () => {
    if (isUser) {
      return (
        <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
          <span className="text-white text-sm font-medium">You</span>
        </div>
      )
    }

    if (isAssistant) {
      return (
        <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center flex-shrink-0">
          <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        </div>
      )
    }

    return null
  }

  const getMessageBackground = () => {
    if (isUser) return 'bg-blue-50 border-blue-200'
    if (isAssistant) return 'bg-gray-50 border-gray-200'
    return 'bg-white border-gray-200'
  }

  const getTextColor = () => {
    if (isUser) return 'text-gray-900'
    if (isAssistant) return 'text-gray-900'
    return 'text-gray-700'
  }

  return (
    <div className={`flex space-x-3 ${className}`}>
      {getAvatar()}

      <div className={`flex-1 min-w-0 ${isUser ? 'order-first' : ''}`}>
        <div className={`rounded-lg border p-4 ${getMessageBackground()}`}>
          {/* Message header */}
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-900">
              {isUser ? 'You' : 'AI'}
            </span>
            <span className="text-xs text-gray-500" title={new Date(message.timestamp).toLocaleString()}>
              {formatDate(message.timestamp)} at {formatTimestamp(message.timestamp)}
            </span>
          </div>

          {/* Message content */}
          <div className={`prose prose-sm max-w-none ${getTextColor()}`}>
            {isTyping && !message.content ? (
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                <span className="text-gray-600 ml-2">AI is typing...</span>
              </div>
            ) : (
              <div
                dangerouslySetInnerHTML={{ __html: formatContent(message.content) }}
                className="whitespace-pre-wrap"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
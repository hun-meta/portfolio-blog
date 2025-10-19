'use client'

import React, { useState, useEffect, useRef } from 'react'
import { ChatMessage as ChatMessageType } from '@/types'
import ChatMessage from './ChatMessage'
import SuggestedQuestions from './SuggestedQuestions'
import { ChatService } from '@/lib/services/chat'

interface ChatInterfaceProps {
  projectId: string
  projectContext?: {
    title: string
    overview: string
    technologies: string[]
    category: string
  }
  messages: ChatMessageType[]
  onSendMessage: (message: string) => Promise<void>
  isLoading?: boolean
  className?: string
}

export default function ChatInterface({
  projectId,
  projectContext,
  messages,
  onSendMessage,
  isLoading = false,
  className = ''
}: ChatInterfaceProps) {
  const [inputValue, setInputValue] = useState('')
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([])
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Generate suggested questions when component mounts or project context changes
  useEffect(() => {
    if (projectContext && messages.length === 0) {
      generateSuggestedQuestions()
    }
  }, [projectContext])

  // Focus input when component mounts
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const generateSuggestedQuestions = async () => {
    if (!projectContext) return

    setIsGeneratingQuestions(true)
    try {
      const questions = await ChatService.generateSuggestedQuestions(projectContext)
      setSuggestedQuestions(questions)
    } catch (error) {
      console.error('Failed to generate suggested questions:', error)
      // Use fallback questions
      setSuggestedQuestions([
        'What technologies were used in this project?',
        'What was the main challenge you faced during development?',
        'Can you explain the key features of this project?',
      ])
    } finally {
      setIsGeneratingQuestions(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!inputValue.trim() || isLoading) return

    const message = inputValue.trim()
    setInputValue('')
    setSuggestedQuestions([]) // Hide suggestions after first message

    await onSendMessage(message)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    }
  }

  const handleQuestionSelect = (question: string) => {
    setInputValue(question)
    inputRef.current?.focus()
  }

  const showSuggestions = messages.length === 0 && suggestedQuestions.length > 0

  return (
    <div className={`flex flex-col h-full bg-white rounded-lg shadow-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">AI Assistant</h3>
        {projectContext && (
          <span className="text-sm text-gray-500">About: {projectContext.title}</span>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && !isLoading && (
          <div className="text-center py-8">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-100 rounded-full mb-4">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <p className="text-gray-600 mb-2">Welcome! I'm here to help you learn more about this project.</p>
            <p className="text-sm text-gray-500">Ask me anything about the technologies, implementation, or development process.</p>
          </div>
        )}

        {messages.map((message) => (
          <ChatMessage key={message.id} message={message} />
        ))}

        {isLoading && (
          <div className="flex items-center space-x-2">
            <div className="flex items-center justify-center w-8 h-8 bg-gray-100 rounded-full">
              <svg className="w-4 h-4 text-gray-600 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </div>
            <span className="text-gray-600">AI is thinking...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions */}
      {showSuggestions && (
        <div className="px-4 pb-4 border-t border-gray-200">
          <SuggestedQuestions
            questions={suggestedQuestions}
            onSelectQuestion={handleQuestionSelect}
            isLoading={isGeneratingQuestions}
          />
        </div>
      )}

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-gray-200">
        <div className="flex space-x-2">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about this project..."
              disabled={isLoading}
              rows={1}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none disabled:opacity-50 disabled:cursor-not-allowed"
              style={{
                minHeight: '40px',
                maxHeight: '120px',
                height: 'auto'
              }}
              onInput={(e) => {
                const target = e.target as HTMLTextAreaElement
                target.style.height = 'auto'
                target.style.height = Math.min(target.scrollHeight, 120) + 'px'
              }}
            />
          </div>
          <button
            type="submit"
            disabled={!inputValue.trim() || isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        <p className="mt-2 text-xs text-gray-500">
          Press Enter to send, Shift+Enter for new line
        </p>
      </form>
    </div>
  )
}
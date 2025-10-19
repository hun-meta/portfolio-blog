'use client'

import React, { useState, useEffect } from 'react'
import { ChatSession, ChatMessage as ChatMessageType } from '@/types'
import ChatInterface from './ChatInterface'
import { ChatService } from '@/lib/services/chat'

type Position = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'

interface AIChatWidgetProps {
  projectId: string
  projectTitle: string
  projectContext?: {
    title: string
    overview: string
    technologies: string[]
    category: string
  }
  isOpen?: boolean
  onToggle?: (isOpen: boolean) => void
  position?: Position
  hasNewMessages?: boolean
  isMinimized?: boolean
  className?: string
}

export default function AIChatWidget({
  projectId,
  projectTitle,
  projectContext,
  isOpen = false,
  onToggle,
  position = 'bottom-right',
  hasNewMessages = false,
  isMinimized = false,
  className = ''
}: AIChatWidgetProps) {
  const [isInternalOpen, setIsInternalOpen] = useState(isOpen)
  const [isInternalMinimized, setIsInternalMinimized] = useState(isMinimized)
  const [session, setSession] = useState<ChatSession | null>(null)
  const [messages, setMessages] = useState<ChatMessageType[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)

  const isControlled = onToggle !== undefined
  const currentIsOpen = isControlled ? isOpen : isInternalOpen
  const currentIsMinimized = isControlled ? isMinimized : isInternalMinimized

  // Initialize chat session
  useEffect(() => {
    if (projectId) {
      initializeChat()
    }
  }, [projectId])

  const initializeChat = async () => {
    try {
      const chatSession = await ChatService.getOrCreateSession(projectId)
      setSession(chatSession)
      setMessages(chatSession.messages)
    } catch (error) {
      console.error('Failed to initialize chat:', error)
    }
  }

  const handleToggle = () => {
    if (isControlled) {
      onToggle(!currentIsOpen)
    } else {
      setIsInternalOpen(!currentIsOpen)
    }

    // Clear unread count when opening
    if (!currentIsOpen) {
      setUnreadCount(0)
    }
  }

  const handleSendMessage = async (message: string) => {
    if (!session) return

    setIsLoading(true)

    try {
      // Add user message immediately for better UX
      const userMessage: ChatMessageType = {
        id: `temp-${Date.now()}`,
        role: 'user',
        content: message,
        timestamp: new Date().toISOString()
      }
      setMessages(prev => [...prev, userMessage])

      // Process message through service
      const assistantMessage = await ChatService.processMessage(
        session.id,
        message,
        projectContext
      )

      // Update messages with the actual response
      setMessages(prev => [...prev.slice(0, -1), userMessage, assistantMessage])

      // Update session
      const updatedSession = await ChatService.getOrCreateSession(projectId)
      setSession(updatedSession)

      // Increment unread count if widget is closed
      if (!currentIsOpen) {
        setUnreadCount(prev => prev + 2) // User + AI message
      }
    } catch (error) {
      console.error('Failed to send message:', error)

      // Add error message
      const errorMessage: ChatMessageType = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: 'I apologize, but I\'m having trouble responding right now. Please try again later.',
        timestamp: new Date().toISOString()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const getPositionClasses = () => {
    const baseClasses = 'fixed z-50'

    switch (position) {
      case 'bottom-right':
        return `${baseClasses} bottom-4 right-4`
      case 'bottom-left':
        return `${baseClasses} bottom-4 left-4`
      case 'top-right':
        return `${baseClasses} top-4 right-4`
      case 'top-left':
        return `${baseClasses} top-4 left-4`
      default:
        return `${baseClasses} bottom-4 right-4`
    }
  }

  const getWidgetPositionClasses = () => {
    switch (position) {
      case 'bottom-right':
        return 'origin-bottom-right'
      case 'bottom-left':
        return 'origin-bottom-left'
      case 'top-right':
        return 'origin-top-right'
      case 'top-left':
        return 'origin-top-left'
      default:
        return 'origin-bottom-right'
    }
  }

  if (!currentIsOpen || currentIsMinimized) {
    // Toggle button
    return (
      <div className={`${getPositionClasses()} ${className}`}>
        <button
          onClick={handleToggle}
          className="relative flex items-center justify-center w-14 h-14 bg-blue-600 text-white rounded-full shadow-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-all hover:scale-105"
          aria-label="Chat with AI about this project"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>

          {/* Unread indicator */}
          {(unreadCount > 0 || hasNewMessages) && (
            <span className="absolute -top-1 -right-1 w-6 h-6 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center" data-testid="unread-indicator">
              {unreadCount > 0 ? (unreadCount > 9 ? '9+' : unreadCount) : '!'}
            </span>
          )}

          {/* Pulse animation for new messages */}
          {hasNewMessages && (
            <span className="absolute inset-0 rounded-full bg-blue-400 animate-ping opacity-75"></span>
          )}
        </button>
      </div>
    )
  }

  // Full chat widget
  return (
    <div className={`${getPositionClasses()} ${className}`}>
      <div
        className={`
          ${getWidgetPositionClasses()}
          transform transition-all duration-300 ease-in-out
          ${currentIsOpen ? 'scale-100 opacity-100' : 'scale-95 opacity-0'}
        `}
        data-testid="ai-chat-widget"
      >
        <div className="w-96 h-[600px] bg-white rounded-lg shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between p-4 bg-blue-600 text-white border-b border-blue-700">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold">{projectTitle}</h3>
                <p className="text-xs text-blue-100">AI Assistant</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              {/* Minimize button */}
              <button
                onClick={() => {
                  if (isControlled) {
                    // Handle minimize through parent
                    onToggle(false)
                  } else {
                    setIsInternalMinimized(true)
                    setIsInternalOpen(false)
                  }
                }}
                className="p-1 hover:bg-blue-700 rounded-full transition-colors"
                title="Minimize chat"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                </svg>
              </button>

              {/* Close button */}
              <button
                onClick={() => handleToggle()}
                className="p-1 hover:bg-blue-700 rounded-full transition-colors"
                title="Close chat"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Chat Interface */}
          <div className="flex-1 overflow-hidden">
            <ChatInterface
              projectId={projectId}
              projectContext={projectContext}
              messages={messages}
              onSendMessage={handleSendMessage}
              isLoading={isLoading}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
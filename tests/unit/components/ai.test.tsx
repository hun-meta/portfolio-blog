import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import ChatInterface from '@/components/ai/ChatInterface'
import ChatMessage from '@/components/ai/ChatMessage'
import SuggestedQuestions from '@/components/ai/SuggestedQuestions'
import AIChatWidget from '@/components/ai/AIChatWidget'
import { ChatSession, ChatMessage as ChatMessageType } from '@/types'

// Mock AI functions
vi.mock('@/lib/ai', () => ({
  generateChatCompletion: vi.fn(),
  generateSuggestedQuestions: vi.fn(),
}))

// Mock database functions
vi.mock('@/lib/db', () => ({
  query: vi.fn(),
  queryOne: vi.fn(),
  transaction: vi.fn(),
}))

const mockGenerateChatCompletion = vi.mocked(await import('@/lib/ai')).generateChatCompletion
const mockGenerateSuggestedQuestions = vi.mocked(await import('@/lib/ai')).generateSuggestedQuestions
const mockQuery = vi.mocked(await import('@/lib/db')).query
const mockQueryOne = vi.mocked(await import('@/lib/db')).queryOne

describe('AI Chat Components', () => {
  const mockProjectId = 'project-1'
  const mockMessages: ChatMessageType[] = [
    { id: '1', role: 'user', content: 'Tell me about this project', timestamp: '2024-01-01T00:00:00Z' },
    { id: '2', role: 'assistant', content: 'This is a comprehensive portfolio project...', timestamp: '2024-01-01T00:00:01Z' },
  ]

  const mockSuggestedQuestions = [
    'What technologies were used in this project?',
    'What was the main challenge you faced?',
    'How long did it take to complete?',
  ]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('ChatInterface Component', () => {
    it('should render chat messages', () => {
      render(
        <ChatInterface
          projectId={mockProjectId}
          messages={mockMessages}
          onSendMessage={vi.fn()}
          isLoading={false}
        />
      )

      expect(screen.getByText('Tell me about this project')).toBeInTheDocument()
      expect(screen.getByText('This is a comprehensive portfolio project...')).toBeInTheDocument()
    })

    it('should show loading state', () => {
      render(
        <ChatInterface
          projectId={mockProjectId}
          messages={mockMessages}
          onSendMessage={vi.fn()}
          isLoading={true}
        />
      )

      expect(screen.getByText('AI is thinking...')).toBeInTheDocument()
    })

    it('should call onSendMessage when message is sent', async () => {
      const mockOnSendMessage = vi.fn()
      mockGenerateChatCompletion.mockResolvedValue('AI response')

      render(
        <ChatInterface
          projectId={mockProjectId}
          messages={mockMessages}
          onSendMessage={mockOnSendMessage}
          isLoading={false}
        />
      )

      const input = screen.getByPlaceholder('Ask about this project...')
      const sendButton = screen.getByRole('button', { name: 'Send' })

      fireEvent.change(input, { target: { value: 'New question' } })
      fireEvent.click(sendButton)

      await waitFor(() => {
        expect(mockOnSendMessage).toHaveBeenCalledWith('New question')
      })
    })

    it('should handle keyboard shortcuts', async () => {
      const mockOnSendMessage = vi.fn()
      mockGenerateChatCompletion.mockResolvedValue('AI response')

      render(
        <ChatInterface
          projectId={mockProjectId}
          messages={mockMessages}
          onSendMessage={mockOnSendMessage}
          isLoading={false}
        />
      )

      const input = screen.getByPlaceholder('Ask about this project...')

      // Test Enter key to send
      fireEvent.change(input, { target: { value: 'Test message' } })
      fireEvent.keyDown(input, { key: 'Enter' })

      await waitFor(() => {
        expect(mockOnSendMessage).toHaveBeenCalledWith('Test message')
      })
    })

    it('should disable input while loading', () => {
      render(
        <ChatInterface
          projectId={mockProjectId}
          messages={mockMessages}
          onSendMessage={vi.fn()}
          isLoading={true}
        />
      )

      const input = screen.getByPlaceholder('Ask about this project...')
      const sendButton = screen.getByRole('button', { name: 'Send' })

      expect(input).toBeDisabled()
      expect(sendButton).toBeDisabled()
    })

    it('should clear input after sending message', async () => {
      const mockOnSendMessage = vi.fn()
      mockGenerateChatCompletion.mockResolvedValue('AI response')

      render(
        <ChatInterface
          projectId={mockProjectId}
          messages={mockMessages}
          onSendMessage={mockOnSendMessage}
          isLoading={false}
        />
      )

      const input = screen.getByPlaceholder('Ask about this project...')
      const sendButton = screen.getByRole('button', { name: 'Send' })

      fireEvent.change(input, { target: { value: 'Test message' } })
      fireEvent.click(sendButton)

      await waitFor(() => {
        expect(input).toHaveValue('')
      })
    })

    it('should show suggested questions when no messages exist', () => {
      render(
        <ChatInterface
          projectId={mockProjectId}
          messages={[]}
          onSendMessage={vi.fn()}
          isLoading={false}
        />
      )

      expect(screen.getByText('Try asking about:')).toBeInTheDocument()
    })

    it('should handle empty messages array', () => {
      render(
        <ChatInterface
          projectId={mockProjectId}
          messages={[]}
          onSendMessage={vi.fn()}
          isLoading={false}
        />
      )

      expect(screen.getByPlaceholder('Ask about this project...')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
    })
  })

  describe('ChatMessage Component', () => {
    it('should render user message correctly', () => {
      const userMessage: ChatMessageType = {
        id: '1',
        role: 'user',
        content: 'What technologies did you use?',
        timestamp: '2024-01-01T12:00:00Z',
      }

      render(<ChatMessage message={userMessage} />)

      expect(screen.getByText('What technologies did you use?')).toBeInTheDocument()
      expect(screen.getByText('You')).toBeInTheDocument()
      expect(screen.getByText('12:00 PM')).toBeInTheDocument()
    })

    it('should render assistant message correctly', () => {
      const assistantMessage: ChatMessageType = {
        id: '2',
        role: 'assistant',
        content: 'I used React, TypeScript, and Next.js for this project.',
        timestamp: '2024-01-01T12:01:00Z',
      }

      render(<ChatMessage message={assistantMessage} />)

      expect(screen.getByText('I used React, TypeScript, and Next.js for this project.')).toBeInTheDocument()
      expect(screen.getByText('AI')).toBeInTheDocument()
      expect(screen.getByText('12:01 PM')).toBeInTheDocument()
    })

    it('should format timestamps correctly', () => {
      const message: ChatMessageType = {
        id: '1',
        role: 'user',
        content: 'Test message',
        timestamp: '2024-01-15T14:30:45Z',
      }

      render(<ChatMessage message={message} />)

      expect(screen.getByText('2:30 PM')).toBeInTheDocument()
      expect(screen.getByText('Jan 15, 2024')).toBeInTheDocument()
    })

    it('should handle long messages with proper formatting', () => {
      const longMessage: ChatMessageType = {
        id: '1',
        role: 'assistant',
        content: 'This is a very long message that spans multiple lines and should be formatted properly with proper line breaks and spacing to ensure readability. It contains detailed information about the project implementation, architecture decisions, and technical details.',
        timestamp: '2024-01-01T12:00:00Z',
      }

      render(<ChatMessage message={longMessage} />)

      const messageContent = screen.getByText(/This is a very long message/)
      expect(messageContent).toBeInTheDocument()
    })

    it('should render code blocks in messages', () => {
      const codeMessage: ChatMessageType = {
        id: '1',
        role: 'assistant',
        content: 'Here is the code:\n\n```javascript\nconst hello = "world";\nconsole.log(hello);\n```',
        timestamp: '2024-01-01T12:00:00Z',
      }

      render(<ChatMessage message={codeMessage} />)

      expect(screen.getByText('const hello = "world";')).toBeInTheDocument()
      expect(screen.getByText('console.log(hello);')).toBeInTheDocument()
    })

    it('should show typing indicator for assistant messages', () => {
      const message: ChatMessageType = {
        id: '1',
        role: 'assistant',
        content: '',
        timestamp: '2024-01-01T12:00:00Z',
      }

      render(<ChatMessage message={message} isTyping={true} />)

      expect(screen.getByText('AI is typing...')).toBeInTheDocument()
    })

    it('should apply appropriate styling for different roles', () => {
      const userMessage: ChatMessageType = {
        id: '1',
        role: 'user',
        content: 'User message',
        timestamp: '2024-01-01T12:00:00Z',
      }

      const assistantMessage: ChatMessageType = {
        id: '2',
        role: 'assistant',
        content: 'Assistant message',
        timestamp: '2024-01-01T12:01:00Z',
      }

      const { container: userContainer } = render(<ChatMessage message={userMessage} />).container
      const { container: assistantContainer } = render(<ChatMessage message={assistantMessage} />).container

      expect(userContainer).toHaveClass('bg-blue-50')
      expect(assistantContainer).toHaveClass('bg-gray-50')
    })
  })

  describe('SuggestedQuestions Component', () => {
    it('should render suggested questions', () => {
      render(
        <SuggestedQuestions
          questions={mockSuggestedQuestions}
          onSelectQuestion={vi.fn()}
        />
      )

      expect(screen.getByText('What technologies were used in this project?')).toBeInTheDocument()
      expect(screen.getByText('What was the main challenge you faced?')).toBeInTheDocument()
      expect(screen.getByText('How long did it take to complete?')).toBeInTheDocument()
    })

    it('should call onSelectQuestion when question is clicked', () => {
      const mockOnSelectQuestion = vi.fn()
      render(
        <SuggestedQuestions
          questions={mockSuggestedQuestions}
          onSelectQuestion={mockOnSelectQuestion}
        />
      )

      const firstQuestion = screen.getByText('What technologies were used in this project?')
      fireEvent.click(firstQuestion)

      expect(mockOnSelectQuestion).toHaveBeenCalledWith('What technologies were used in this project?')
    })

    it('should show loading state', () => {
      render(
        <SuggestedQuestions
          questions={[]}
          onSelectQuestion={vi.fn()}
          isLoading={true}
        />
      )

      expect(screen.getByText('Generating suggested questions...')).toBeInTheDocument()
    })

    it('should handle empty questions array', () => {
      render(
        <SuggestedQuestions
          questions={[]}
          onSelectQuestion={vi.fn()}
          isLoading={false}
        />
      )

      expect(screen.queryByText('Try asking about:')).not.toBeInTheDocument()
    })

    should('show error state', () => {
      render(
        <SuggestedQuestions
          questions={[]}
          onSelectQuestion={vi.fn()}
          error="Failed to generate questions"
        />
      )

      expect(screen.getByText('Failed to load suggested questions')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Try Again' })).toBeInTheDocument()
    })

    it('should handle retry on error', async () => {
      const mockOnSelectQuestion = vi.fn()
      render(
        <SuggestedQuestions
          questions={[]}
          onSelectQuestion={mockOnSelectQuestion}
          error="Failed to generate questions"
        />
      )

      const retryButton = screen.getByRole('button', { name: 'Try Again' })
      fireEvent.click(retryButton)

      // Should trigger retry logic
      expect(retryButton).toBeInTheDocument()
    })
  })

  describe('AIChatWidget Component', () => {
    it('should render collapsed widget initially', () => {
      render(
        <AIChatWidget
          projectId={mockProjectId}
          projectTitle="Test Project"
          isOpen={false}
          onToggle={vi.fn()}
        />
      )

      expect(screen.getByRole('button', { name: 'Chat with AI' })).toBeInTheDocument()
      expect(screen.queryByText('Test Project')).not.toBeVisible()
    })

    it('should expand widget when opened', () => {
      render(
        <AIChatWidget
          projectId={mockProjectId}
          projectTitle="Test Project"
          isOpen={true}
          onToggle={vi.fn()}
        />
      )

      expect(screen.getByText('Test Project')).toBeInTheDocument()
      expect(screen.getByPlaceholder('Ask about this project...')).toBeInTheDocument()
    })

    it('should call onToggle when toggle button is clicked', () => {
      const mockOnToggle = vi.fn()
      render(
        <AIChatWidget
          projectId={mockProjectId}
          projectTitle="Test Project"
          isOpen={false}
          onToggle={mockOnToggle}
        />
      )

      const toggleButton = screen.getByRole('button', { name: 'Chat with AI' })
      fireEvent.click(toggleButton)

      expect(mockOnToggle).toHaveBeenCalledWith(true)
    })

    it('should show unread message indicator', () => {
      render(
        <AIChatWidget
          projectId={mockProjectId}
          projectTitle="Test Project"
          isOpen={false}
          onToggle={vi.fn()}
          hasNewMessages={true}
        />
      )

      const indicator = screen.getByRole('button', { name: 'Chat with AI' }).querySelector('[data-testid="unread-indicator"]')
      expect(indicator).toBeInTheDocument()
    })

    it('should render chat interface when open', () => {
      render(
        <AIChatWidget
          projectId={mockProjectId}
          projectTitle="Test Project"
          isOpen={true}
          onToggle={vi.fn()}
        />
      )

      expect(screen.getByRole('button', { name: 'Close Chat' })).toBeInTheDocument()
      expect(screen.getByTestId('chat-interface')).toBeInTheDocument()
    })

    it('should handle different positions', () => {
      const positions = ['bottom-right', 'bottom-left', 'top-right', 'top-left'] as const

      positions.forEach((position) => {
        const { unmount } = render(
          <AIChatWidget
            projectId={mockProjectId}
            projectTitle="Test Project"
            isOpen={true}
            position={position}
            onToggle={vi.fn()}
          />
        )

        const widget = screen.getByTestId('ai-chat-widget')
        expect(widget).toHaveClass(expect.stringContaining(position))
        unmount()
      })
    })

    it('should be minimized when minimized', () => {
      render(
        <AIChatWidget
          projectId={mockProjectId}
          projectTitle="Test Project"
          isOpen={true}
          isMinimized={true}
          onToggle={vi.fn()}
        />
      )

      expect(screen.getByRole('button', { name: 'Chat with AI' })).toBeInTheDocument()
      expect(screen.queryByPlaceholder('Ask about this project...')).not.toBeInTheDocument()
    })
  })
})
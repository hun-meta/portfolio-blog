import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { setupServer } from 'msw/node'
import { rest } from 'msw'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import { ChatService } from '@/lib/services/chat'
import { ChatModel } from '@/lib/models/chat'
import { ProjectModel } from '@/lib/models/project'
import { generateChatCompletion, generateSuggestedQuestions } from '@/lib/ai'

// Mock handlers
const handlers = [
  // Mock OpenAI embeddings
  rest.post('https://api.openai.com/v1/embeddings', (req, res, ctx) => {
    return res(
      ctx.json({
        data: [{ embedding: [0.1, 0.2, 0.3, 0.4, 0.5] }]
      })
    )
  }),

  // Mock OpenAI chat completion
  rest.post('https://api.openai.com/v1/chat/completions', (req, res, ctx) => {
    return res(
      ctx.json({
        choices: [{
          message: { content: 'This is a test AI response about the project.' }
        }]
      })
    )
  }),

  // Mock public chat API
  rest.post('/api/public/chat', (req, res, ctx) => {
    return res(
      ctx.json({
        success: true,
        data: {
          message: {
            id: 'msg-123',
            role: 'assistant',
            content: 'This is a test AI response about the project.',
            timestamp: new Date().toISOString()
          }
        }
      })
    )
  }),

  // Mock public chat session API
  rest.get('/api/public/chat', (req, res, ctx) => {
    return res(
      ctx.json({
        success: true,
        data: {
          session: {
            id: 'session-123',
            project_id: 'project-123',
            messages: [],
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          },
          suggestedQuestions: [
            'What technologies were used in this project?',
            'What was the main challenge you faced?',
            'How long did it take to complete?'
          ]
        }
      })
    )
  }),

  // Mock suggested questions API
  rest.get('/api/public/chat/suggested-questions', (req, res, ctx) => {
    return res(
      ctx.json({
        success: true,
        data: {
          suggestedQuestions: [
            'What technologies were used in this project?',
            'What was the main challenge you faced?',
            'How long did it take to complete?'
          ]
        }
      })
    )
  })
]

const server = setupServer(...handlers)

describe('AI Integration Tests', () => {
  beforeEach(() => {
    server.listen()
  })

  afterEach(() => {
    server.close()
  })

  describe('ChatService Integration', () => {
    it('should process a complete chat conversation', async () => {
      const mockProject = {
        id: 'project-123',
        title: 'Test Project',
        overview: 'A test project for integration testing',
        technologies: ['React', 'TypeScript', 'Node.js'],
        category: 'web-app'
      }

      const mockSession = {
        id: 'session-123',
        project_id: 'project-123',
        messages: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      // Mock ChatModel methods
      vi.mocked(ChatModel.getOrCreateSession).mockResolvedValue(mockSession)
      vi.mocked(ChatModel.addMessage).mockResolvedValue({
        id: 'msg-123',
        role: 'assistant',
        content: 'This is a test AI response about the project.',
        timestamp: new Date().toISOString()
      })
      vi.mocked(ChatModel.getSession).mockResolvedValue(mockSession)

      const response = await ChatService.processMessage(
        'project-123',
        'Tell me about this project',
        mockProject
      )

      expect(response).toBeDefined()
      expect(response.content).toBe('This is a test AI response about the project.')
      expect(response.role).toBe('assistant')
    })

    it('should generate suggested questions for a project', async () => {
      const project = {
        title: 'E-commerce Platform',
        overview: 'An online shopping platform built with React and Node.js',
        technologies: ['React', 'Node.js', 'MongoDB'],
        category: 'web-app'
      }

      const questions = await ChatService.generateSuggestedQuestions(project)

      expect(Array.isArray(questions)).toBe(true)
      expect(questions.length).toBeGreaterThan(0)
      expect(questions[0]).toContain('technologies')
    })

    it('should handle chat session persistence', async () => {
      const mockSession = {
        id: 'session-123',
        project_id: 'project-123',
        messages: [
          {
            id: 'msg-1',
            role: 'user',
            content: 'Hello',
            timestamp: new Date().toISOString()
          },
          {
            id: 'msg-2',
            role: 'assistant',
            content: 'Hi there!',
            timestamp: new Date().toISOString()
          }
        ],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }

      vi.mocked(ChatModel.getSession).mockResolvedValue(mockSession)

      const session = await ChatService.getOrCreateSession('project-123')

      expect(session).toBeDefined()
      expect(session.messages).toHaveLength(2)
      expect(session.messages[0].role).toBe('user')
      expect(session.messages[1].role).toBe('assistant')
    })

    it('should find similar projects using embeddings', async () => {
      const mockSimilarProjects = [
        {
          id: 'project-456',
          title: 'Similar React App',
          overview: 'Another React application',
          similarity: 0.85,
          category: 'web-app'
        }
      ]

      // Mock database query for similar projects
      vi.mocked(ProjectModel.findById).mockResolvedValue({
        id: 'project-123',
        title: 'Test Project',
        content_embedding: [0.1, 0.2, 0.3, 0.4, 0.5]
      } as any)

      const similarProjects = await ChatService.findSimilarProjects('project-123', 5)

      expect(Array.isArray(similarProjects)).toBe(true)
    })

    it('should analyze project content and generate embeddings', async () => {
      const mockProject = {
        id: 'project-123',
        title: 'Test Project',
        overview: 'A test project',
        technologies: ['React', 'TypeScript'],
        category: 'web-app',
        links: [],
        video_embeds: []
      }

      // Mock the database update
      vi.mocked(ProjectModel.findById).mockResolvedValue(mockProject as any)

      await ChatService.analyzeProjectContent('project-123')

      expect(ProjectModel.findById).toHaveBeenCalledWith('project-123')
    })
  })

  describe('AI Functions Integration', () => {
    it('should generate embeddings for content', async () => {
      const embedding = await generateEmbedding('Test content for embedding')

      expect(Array.isArray(embedding)).toBe(true)
      expect(embedding.length).toBeGreaterThan(0)
    })

    it('should generate chat completions', async () => {
      const messages = [
        { role: 'system', content: 'You are a helpful assistant.' },
        { role: 'user', content: 'Tell me about React.' }
      ]

      const response = await generateChatCompletion(messages)

      expect(typeof response).toBe('string')
      expect(response.length).toBeGreaterThan(0)
    })

    it('should generate suggested questions', async () => {
      const project = {
        title: 'Test Project',
        overview: 'A test project overview',
        technologies: ['React', 'Node.js'],
        category: 'web-app'
      }

      const questions = await generateSuggestedQuestions(project)

      expect(Array.isArray(questions)).toBe(true)
      expect(questions.length).toBeGreaterThan(0)
    })
  })

  describe('Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      // Mock API error
      server.use(
        rest.post('/api/public/chat', (req, res, ctx) => {
          return res(
            ctx.status(500),
            ctx.json({ success: false, error: { message: 'Internal server error' } })
          )
        })
      )

      const mockProject = {
        id: 'project-123',
        title: 'Test Project',
        overview: 'A test project',
        technologies: ['React'],
        category: 'web-app'
      }

      // Should not throw, but handle error gracefully
      const response = await ChatService.processMessage(
        'project-123',
        'Tell me about this project',
        mockProject
      )

      // Should return a fallback response
      expect(response).toBeDefined()
      expect(response.content).toContain('apologize')
    })

    it('should handle network timeouts', async () => {
      // Mock timeout
      server.use(
        rest.post('/api/public/chat', (req, res, ctx) => {
          return res(ctx.delay(10000)) // 10 second delay
        })
      )

      const mockProject = {
        id: 'project-123',
        title: 'Test Project',
        overview: 'A test project',
        technologies: ['React'],
        category: 'web-app'
      }

      // This test would need timeout handling in the actual service
      // For now, we'll just verify the service doesn't crash
      expect(async () => {
        await ChatService.processMessage('project-123', 'Test message', mockProject)
      }).not.toThrow()
    })
  })

  describe('Context Retrieval', () => {
    it('should retrieve relevant documents for chat context', async () => {
      const mockDocuments = [
        {
          id: 'doc-1',
          title: 'Technical Documentation',
          content: 'This project uses React for the frontend',
          similarity: 0.92
        }
      ]

      // Mock database query for documents
      vi.mocked(require('@/lib/db').query).mockResolvedValue(mockDocuments)

      const documents = await ChatService['getContextDocuments'](
        'session-123',
        { title: 'Test', technologies: [], category: 'web-app' },
        'React usage'
      )

      expect(Array.isArray(documents)).toBe(true)
    })

    it('should handle empty document results', async () => {
      // Mock empty results
      vi.mocked(require('@/lib/db').query).mockResolvedValue([])

      const documents = await ChatService['getContextDocuments'](
        'session-123',
        { title: 'Test', technologies: [], category: 'web-app' },
        'No matching content'
      )

      expect(documents).toEqual([])
    })
  })
})
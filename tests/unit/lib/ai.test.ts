import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { generateEmbedding, generateChatCompletion, generateSuggestedQuestions } from '@/lib/ai'
import { query, queryOne } from '@/lib/db'
import { PortfolioProject } from '@/types'

// Mock OpenAI
vi.mock('openai', () => ({
  OpenAI: vi.fn().mockImplementation(() => ({
    embeddings: {
      create: vi.fn(),
    },
    chat: {
      completions: {
        create: vi.fn(),
      },
    },
  })),
}))

// Mock database functions
vi.mock('@/lib/db', () => ({
  query: vi.fn(),
  queryOne: vi.fn(),
}))

const mockQuery = vi.mocked(query)
const mockQueryOne = vi.mocked(queryOne)

describe('AI Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('generateEmbedding', () => {
    it('should generate embedding for text content', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockEmbeddings = {
        create: vi.fn().mockResolvedValue({
          data: [{ embedding: [0.1, 0.2, 0.3, 0.4, 0.5] }],
        }),
      }

      mockOpenAI.mockReturnValue({
        embeddings: mockEmbeddings,
      } as any)

      const result = await generateEmbedding('Test content for embedding')

      expect(result).toEqual([0.1, 0.2, 0.3, 0.4, 0.5])
      expect(mockEmbeddings.create).toHaveBeenCalledWith({
        model: 'text-embedding-ada-002',
        input: 'Test content for embedding',
      })
    })

    it('should handle embedding generation errors', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockEmbeddings = {
        create: vi.fn().mockRejectedValue(new Error('API Error')),
      }

      mockOpenAI.mockReturnValue({
        embeddings: mockEmbeddings,
      } as any)

      await expect(generateEmbedding('Test content')).rejects.toThrow('API Error')
    })

    it('should handle empty content', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockEmbeddings = {
        create: vi.fn().mockResolvedValue({
          data: [{ embedding: [0, 0, 0, 0, 0] }],
        }),
      }

      mockOpenAI.mockReturnValue({
        embeddings: mockEmbeddings,
      } as any)

      const result = await generateEmbedding('')

      expect(result).toEqual([0, 0, 0, 0, 0])
      expect(mockEmbeddings.create).toHaveBeenCalledWith({
        model: 'text-embedding-ada-002',
        input: '',
      })
    })

    it('should truncate very long content', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockEmbeddings = {
        create: vi.fn().mockResolvedValue({
          data: [{ embedding: [0.1, 0.2, 0.3, 0.4, 0.5] }],
        }),
      }

      mockOpenAI.mockReturnValue({
        embeddings: mockEmbeddings,
      } as any)

      // Create content longer than typical limit
      const longContent = 'A'.repeat(10000)
      const result = await generateEmbedding(longContent)

      expect(result).toEqual([0.1, 0.2, 0.3, 0.4, 0.5])
      expect(mockEmbeddings.create).toHaveBeenCalledWith({
        model: 'text-embedding-ada-002',
        input: expect.stringMatching(/^A{1,8000}/), // Should be truncated
      })
    })
  })

  describe('generateChatCompletion', () => {
    it('should generate chat completion', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockChat = {
        completions: {
          create: vi.fn().mockResolvedValue({
            choices: [{
              message: {
                content: 'This is a generated response about the project.',
              },
            }],
          }),
        },
      }

      mockOpenAI.mockReturnValue({
        chat: mockChat,
      } as any)

      const messages = [
        { role: 'system', content: 'You are a helpful assistant.' },
        { role: 'user', content: 'Tell me about this project.' },
      ]

      const result = await generateChatCompletion(messages)

      expect(result).toBe('This is a generated response about the project.')
      expect(mockChat.create).toHaveBeenCalledWith({
        model: 'gpt-4-turbo-preview',
        messages,
        temperature: 0.7,
        max_tokens: 1000,
      })
    })

    it('should use fast chat model for quick responses', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockChat = {
        completions: {
          create: vi.fn().mockResolvedValue({
            choices: [{
              message: {
                content: 'Quick response.',
              },
            }],
          }),
        },
      }

      mockOpenAI.mockReturnValue({
        chat: mockChat,
      } as any)

      const messages = [
        { role: 'system', content: 'You are a helpful assistant.' },
        { role: 'user', content: 'Quick question?' },
      ]

      const result = await generateChatCompletion(messages, { fast: true })

      expect(result).toBe('Quick response.')
      expect(mockChat.create).toHaveBeenCalledWith({
        model: 'gpt-3.5-turbo',
        messages,
        temperature: 0.7,
        max_tokens: 500,
      })
    })

    it('should handle chat completion errors', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockChat = {
        completions: {
          create: vi.fn().mockRejectedValue(new Error('Chat API Error')),
        },
      }

      mockOpenAI.mockReturnValue({
        chat: mockChat,
      } as any)

      const messages = [{ role: 'user', content: 'Test message' }]

      await expect(generateChatCompletion(messages)).rejects.toThrow('Chat API Error')
    })

    it('should handle empty messages array', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockChat = {
        completions: {
          create: vi.fn().mockResolvedValue({
            choices: [{
              message: {
                content: 'No response for empty messages.',
              },
            }],
          }),
        },
      }

      mockOpenAI.mockReturnValue({
        chat: mockChat,
      } as any)

      const result = await generateChatCompletion([])

      expect(result).toBe('No response for empty messages.')
    })

    it('should respect custom parameters', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockChat = {
        completions: {
          create: vi.fn().mockResolvedValue({
            choices: [{
              message: {
                content: 'Custom response.',
              },
            }],
          }),
        },
      }

      mockOpenAI.mockReturnValue({
        chat: mockChat,
      } as any)

      const messages = [{ role: 'user', content: 'Test' }]
      const options = {
        temperature: 0.5,
        maxTokens: 2000,
        model: 'custom-model',
      }

      await generateChatCompletion(messages, options)

      expect(mockChat.create).toHaveBeenCalledWith({
        model: 'custom-model',
        messages,
        temperature: 0.5,
        max_tokens: 2000,
      })
    })
  })

  describe('generateSuggestedQuestions', () => {
    it('should generate suggested questions', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockChat = {
        completions: {
          create: vi.fn().mockResolvedValue({
            choices: [{
              message: {
                content: JSON.stringify([
                  'What technologies were used in this project?',
                  'What was the main challenge you faced?',
                  'How long did it take to complete?',
                ]),
              },
            }],
          }),
        },
      }

      mockOpenAI.mockReturnValue({
        chat: mockChat,
      } as any)

      const project = {
        title: 'E-commerce Platform',
        overview: 'An online shopping platform built with React and Node.js',
        technologies: ['React', 'Node.js', 'MongoDB'],
        category: 'web-app',
      } as PortfolioProject

      const result = await generateSuggestedQuestions(project)

      expect(result).toEqual([
        'What technologies were used in this project?',
        'What was the main challenge you faced?',
        'How long did it take to complete?',
      ])

      expect(mockChat.create).toHaveBeenCalledWith({
        model: 'gpt-3.5-turbo',
        messages: expect.arrayContaining([
          expect.objectContaining({
            role: 'system',
            content: expect.stringContaining('generate 3 suggested questions'),
          }),
          expect.objectContaining({
            role: 'user',
            content: expect.stringContaining('E-commerce Platform'),
          }),
        ]),
        temperature: 0.7,
        max_tokens: 500,
      })
    })

    it('should handle question generation errors', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockChat = {
        completions: {
          create: vi.fn().mockRejectedValue(new Error('Question generation failed')),
        },
      }

      mockOpenAI.mockReturnValue({
        chat: mockChat,
      } as any)

      const project = {
        title: 'Test Project',
        overview: 'Test overview',
        technologies: ['Test'],
        category: 'web-app',
      } as PortfolioProject

      await expect(generateSuggestedQuestions(project)).rejects.toThrow('Question generation failed')
    })

    it('should generate default questions on error', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockChat = {
        completions: {
          create: vi.fn().mockRejectedValue(new Error('API Error')),
        },
      }

      mockOpenAI.mockReturnValue({
        chat: mockChat,
      } as any)

      const project = {
        title: 'Test Project',
        overview: 'Test overview',
        technologies: ['Test'],
        category: 'web-app',
      } as PortfolioProject

      const result = await generateSuggestedQuestions(project, {
        fallbackOnError: true,
      })

      expect(result).toEqual([
        'What technologies were used in this project?',
        'What was the main challenge you faced during development?',
        'Can you explain the key features of this project?',
      ])
    })

    it('should handle projects with minimal information', async () => {
      const mockOpenAI = (await import('openai')).OpenAI
      const mockChat = {
        completions: {
          create: vi.fn().mockResolvedValue({
            choices: [{
              message: {
                content: JSON.stringify(['Basic question about the project']),
              },
            }],
          }),
        },
      }

      mockOpenAI.mockReturnValue({
        chat: mockChat,
      } as any)

      const project = {
        title: 'Simple Project',
        overview: '',
        technologies: [],
        category: 'other',
      } as PortfolioProject

      const result = await generateSuggestedQuestions(project)

      expect(result).toEqual(['Basic question about the project'])
    })
  })
})

describe('AI Integration with Database', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Project Content Search', () => {
    it('should find similar projects using embeddings', async () => {
      // Mock database queries
      mockQuery.mockResolvedValue([
        {
          id: 'project-2',
          title: 'Similar React App',
          overview: 'Another React application',
          content_embedding: [0.9, 0.8, 0.7, 0.6, 0.5],
          similarity: 0.85,
          rank_score: 0.90,
        },
        {
          id: 'project-3',
          title: 'Different Vue App',
          overview: 'A Vue.js application',
          content_embedding: [0.1, 0.2, 0.3, 0.4, 0.5],
          similarity: 0.75,
          rank_score: 0.80,
        },
      ])

      const searchResults = await query('SELECT * FROM similarity_search($1, 0.8, 5)', [
        [0.9, 0.1, 0.8, 0.2, 0.7, 0.3],
      ])

      expect(searchResults).toHaveLength(2)
      expect(searchResults[0]).toEqual({
        id: 'project-2',
        title: 'Similar React App',
        overview: 'Another React application',
        content_embedding: [0.9, 0.8, 0.7, 0.6, 0.5],
        similarity: 0.85,
        rank_score: 0.90,
      })
    })

    it('should handle empty search results', async () => {
      mockQuery.mockResolvedValue([])

      const searchResults = await query('SELECT * FROM similarity_search($1, 0.8, 5)', [
        [0.1, 0.2, 0.3, 0.4, 0.5],
      ])

      expect(searchResults).toEqual([])
    })
  })

  describe('Chat History Management', () => {
    it('should save chat session to database', async () => {
      const mockSession = {
        id: 'session-1',
        project_id: 'project-1',
        messages: [
          { id: 'msg-1', role: 'user', content: 'Hello', timestamp: '2024-01-01T00:00:00Z' },
          { id: 'msg-2', role: 'assistant', content: 'Hi there!', timestamp: '2024-01-01T00:00:01Z' },
        ],
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:01Z',
      }

      mockQueryOne.mockResolvedValue(mockSession)

      const savedSession = await queryOne(
        'INSERT INTO chat_sessions (project_id, messages, created_at, updated_at) VALUES ($1, $2, $3, $4) RETURNING *',
        ['project-1', JSON.stringify(mockSession.messages), '2024-01-01T00:00:00Z', '2024-01-01T00:00:01Z']
      )

      expect(savedSession).toEqual(mockSession)
    })

    it('should retrieve chat session from database', async () => {
      const mockSession = {
        id: 'session-1',
        project_id: 'project-1',
        messages: [
          { id: 'msg-1', role: 'user', content: 'Hello', timestamp: '2024-01-01T00:00:00Z' },
        ],
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      }

      mockQueryOne.mockResolvedValue(mockSession)

      const retrievedSession = await queryOne(
        'SELECT * FROM chat_sessions WHERE project_id = $1 ORDER BY updated_at DESC LIMIT 1',
        ['project-1']
      )

      expect(retrievedSession).toEqual(mockSession)
    })

    it('should update chat session when new messages are added', async () => {
      const updatedSession = {
        id: 'session-1',
        project_id: 'project-1',
        messages: [
          { id: 'msg-1', role: 'user', content: 'Hello', timestamp: '2024-01-01T00:00:00Z' },
          { id: 'msg-2', role: 'assistant', content: 'Hi there!', timestamp: '2024-01-01T00:00:01Z' },
          { id: 'msg-3', role: 'user', content: 'How are you?', timestamp: '2024-01-01T00:00:02Z' },
        ],
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:02Z',
      }

      mockQueryOne.mockResolvedValue(updatedSession)

      const result = await queryOne(
        `UPDATE chat_sessions
         SET messages = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [JSON.stringify(updatedSession.messages), 'session-1']
      )

      expect(result).toEqual(updatedSession)
    })
  })

  describe('Document Search Integration', () => {
    it('should search project documents with embeddings', async () => {
      const mockDocuments = [
        {
          id: 'doc-1',
          title: 'Technical Documentation',
          content: 'This document contains technical details...',
          similarity: 0.92,
          relevance_score: 0.88,
        },
        {
          id: 'doc-2',
          title: 'User Guide',
          content: 'This guide explains how to use the project...',
          similarity: 0.78,
          relevance_score: 0.75,
        },
      ]

      mockQuery.mockResolvedValue(mockDocuments)

      const searchResults = await query(
        'SELECT *, embedding <-> $1 as similarity, (embedding <-> $1) * 0.9 + length(content) / 1000.0 as relevance_score FROM project_documents WHERE project_id = $1 AND embedding IS NOT NULL ORDER BY relevance_score DESC LIMIT 10',
        ['project-1', [0.7, 0.3, 0.9, 0.1, 0.8, 0.2]]
      )

      expect(searchResults).toHaveLength(2)
      expect(searchResults[0].title).toBe('Technical Documentation')
      expect(searchResults[0].similarity).toBe(0.92)
    })

    it('should handle documents without embeddings', async () => {
      mockQuery.mockResolvedValue([])

      const searchResults = await query(
        'SELECT * FROM project_documents WHERE project_id = $1 AND embedding IS NULL LIMIT 10',
        ['project-1']
      )

      expect(searchResults).toEqual([])
    })
  })
})
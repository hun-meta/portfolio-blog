import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST, PUT, DELETE } from '@/app/api/projects/route'
import { GET as getProject, PUT as updateProject, DELETE as deleteProject } from '@/app/api/projects/[id]/route'
import { query, queryOne, transaction } from '@/lib/db'
import { PortfolioProject } from '@/types'

// Mock the database functions
vi.mock('@/lib/db', () => ({
  query: vi.fn(),
  queryOne: vi.fn(),
  transaction: vi.fn(),
}))

// Mock authentication
vi.mock('@/lib/auth', () => ({
  getServerSession: vi.fn(() => Promise.resolve({
    user: { email: 'admin@example.com', name: 'Admin User' }
  })),
  isAdmin: vi.fn(() => true),
}))

const mockQuery = vi.mocked(query)
const mockQueryOne = vi.mocked(queryOne)
const mockTransaction = vi.mocked(transaction)

describe('/api/projects API Endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('GET /api/projects', () => {
    it('should return all projects', async () => {
      const mockProjects: PortfolioProject[] = [
        {
          id: '1',
          title: 'Project 1',
          overview: 'Overview 1',
          category: 'web-app',
          technologies: ['React', 'TypeScript'],
          media_files: [],
          links: [],
          video_embeds: [],
          content_embedding: [],
          is_published: true,
          sort_order: 1,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
        {
          id: '2',
          title: 'Project 2',
          overview: 'Overview 2',
          category: 'mobile-app',
          technologies: ['React Native'],
          media_files: [],
          links: [],
          video_embeds: [],
          content_embedding: [],
          is_published: false,
          sort_order: 2,
          created_at: '2024-01-02T00:00:00Z',
          updated_at: '2024-01-02T00:00:00Z',
        },
      ]

      mockQuery.mockResolvedValue(mockProjects)

      const request = new NextRequest('http://localhost:3000/api/projects')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual(mockProjects)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT * FROM portfolio_projects ORDER BY sort_order ASC, created_at DESC')
      )
    })

    it('should filter published projects', async () => {
      const mockProjects: PortfolioProject[] = [
        {
          id: '1',
          title: 'Published Project',
          overview: 'Overview',
          category: 'web-app',
          technologies: ['React'],
          media_files: [],
          links: [],
          video_embeds: [],
          content_embedding: [],
          is_published: true,
          sort_order: 1,
          created_at: '2024-01-01T00:00:00Z',
          updated_at: '2024-01-01T00:00:00Z',
        },
      ]

      mockQuery.mockResolvedValue(mockProjects)

      const request = new NextRequest('http://localhost:3000/api/projects?published=true')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual(mockProjects)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE is_published = true')
      )
    })

    it('should filter by category', async () => {
      const mockProjects: PortfolioProject[] = []

      mockQuery.mockResolvedValue(mockProjects)

      const request = new NextRequest('http://localhost:3000/api/projects?category=web-app')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE category = $1'),
        ['web-app']
      )
    })

    it('should handle database errors', async () => {
      mockQuery.mockRejectedValue(new Error('Database connection failed'))

      const request = new NextRequest('http://localhost:3000/api/projects')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Failed to fetch projects')
    })
  })

  describe('POST /api/projects', () => {
    const validProjectData = {
      title: 'New Project',
      overview: 'Project overview',
      category: 'web-app',
      technologies: ['React', 'TypeScript'],
      links: [
        { title: 'GitHub', url: 'https://github.com/example/project', type: 'github' },
        { title: 'Live Demo', url: 'https://demo.example.com', type: 'demo' }
      ],
      video_embeds: [
        { title: 'Demo Video', url: 'https://youtube.com/watch?v=123' }
      ],
      is_published: false,
      sort_order: 1,
    }

    it('should create a new project', async () => {
      const mockCreatedProject: PortfolioProject = {
        id: 'new-project-id',
        ...validProjectData,
        media_files: [],
        content_embedding: [],
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      }

      mockQueryOne.mockResolvedValue(mockCreatedProject)

      const request = new NextRequest('http://localhost:3000/api/projects', {
        method: 'POST',
        body: JSON.stringify(validProjectData),
        headers: { 'Content-Type': 'application/json' },
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data.success).toBe(true)
      expect(data.data).toEqual(mockCreatedProject)
      expect(mockQueryOne).toHaveBeenCalledWith(
        expect.stringContaining('INSERT INTO portfolio_projects')
      )
    })

    it('should validate required fields', async () => {
      const invalidData = {
        title: '',
        overview: 'Project overview',
        category: 'web-app',
        technologies: ['React'],
        is_published: false,
        sort_order: 1,
      }

      const request = new NextRequest('http://localhost:3000/api/projects', {
        method: 'POST',
        body: JSON.stringify(invalidData),
        headers: { 'Content-Type': 'application/json' },
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error?.message).toContain('Title is required')
    })

    it('should validate category enum', async () => {
      const invalidData = {
        title: 'New Project',
        overview: 'Project overview',
        category: 'invalid-category',
        technologies: ['React'],
        is_published: false,
        sort_order: 1,
      }

      const request = new NextRequest('http://localhost:3000/api/projects', {
        method: 'POST',
        body: JSON.stringify(invalidData),
        headers: { 'Content-Type': 'application/json' },
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error?.message).toContain('Invalid category')
    })

    it('should handle database errors during creation', async () => {
      mockQueryOne.mockRejectedValue(new Error('Database constraint violation'))

      const request = new NextRequest('http://localhost:3000/api/projects', {
        method: 'POST',
        body: JSON.stringify(validProjectData),
        headers: { 'Content-Type': 'application/json' },
      })

      const response = await POST(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Failed to create project')
    })
  })

  describe('GET /api/projects/[id]', () => {
    it('should return a specific project', async () => {
      const mockProject: PortfolioProject = {
        id: 'project-1',
        title: 'Project 1',
        overview: 'Overview 1',
        category: 'web-app',
        technologies: ['React'],
        media_files: [],
        links: [],
        video_embeds: [],
        content_embedding: [],
        is_published: true,
        sort_order: 1,
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-01T00:00:00Z',
      }

      mockQueryOne.mockResolvedValue(mockProject)

      const request = new NextRequest('http://localhost:3000/api/projects/project-1')
      const response = await getProject(request, { params: Promise.resolve({ id: 'project-1' }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual(mockProject)
      expect(mockQueryOne).toHaveBeenCalledWith(
        expect.stringContaining('SELECT * FROM portfolio_projects WHERE id = $1'),
        ['project-1']
      )
    })

    it('should return 404 for non-existent project', async () => {
      mockQueryOne.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/projects/non-existent')
      const response = await getProject(request, { params: Promise.resolve({ id: 'non-existent' }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Project not found')
    })

    it('should handle invalid project ID format', async () => {
      const request = new NextRequest('http://localhost:3000/api/projects/invalid-id')
      const response = await getProject(request, { params: Promise.resolve({ id: 'invalid-id' }) })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error?.message).toContain('Invalid project ID')
    })
  })

  describe('PUT /api/projects/[id]', () => {
    const updateData = {
      title: 'Updated Project Title',
      overview: 'Updated overview',
      category: 'mobile-app',
      technologies: ['React Native', 'TypeScript'],
      links: [{ title: 'Updated Link', url: 'https://updated.com', type: 'website' }],
      video_embeds: [],
      is_published: true,
      sort_order: 2,
    }

    it('should update an existing project', async () => {
      const mockUpdatedProject: PortfolioProject = {
        id: 'project-1',
        ...updateData,
        media_files: [],
        content_embedding: [],
        created_at: '2024-01-01T00:00:00Z',
        updated_at: '2024-01-02T00:00:00Z',
      }

      mockQueryOne
        .mockResolvedValueOnce({ id: 'project-1' } as PortfolioProject) // Project exists check
        .mockResolvedValueOnce(mockUpdatedProject) // Updated project

      const request = new NextRequest('http://localhost:3000/api/projects/project-1', {
        method: 'PUT',
        body: JSON.stringify(updateData),
        headers: { 'Content-Type': 'application/json' },
      })

      const response = await updateProject(request, { params: Promise.resolve({ id: 'project-1' }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual(mockUpdatedProject)
    })

    it('should return 404 when updating non-existent project', async () => {
      mockQueryOne.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/projects/non-existent', {
        method: 'PUT',
        body: JSON.stringify(updateData),
        headers: { 'Content-Type': 'application/json' },
      })

      const response = await updateProject(request, { params: Promise.resolve({ id: 'non-existent' }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Project not found')
    })

    it('should validate update data', async () => {
      const invalidData = {
        title: '',
        overview: 'Updated overview',
        category: 'mobile-app',
        technologies: ['React Native'],
        is_published: true,
        sort_order: 2,
      }

      const request = new NextRequest('http://localhost:3000/api/projects/project-1', {
        method: 'PUT',
        body: JSON.stringify(invalidData),
        headers: { 'Content-Type': 'application/json' },
      })

      const response = await updateProject(request, { params: Promise.resolve({ id: 'project-1' }) })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error?.message).toContain('Title is required')
    })
  })

  describe('DELETE /api/projects/[id]', () => {
    it('should delete an existing project', async () => {
      mockQueryOne.mockResolvedValue({ id: 'project-1' } as PortfolioProject)

      const request = new NextRequest('http://localhost:3000/api/projects/project-1', {
        method: 'DELETE',
      })

      const response = await deleteProject(request, { params: Promise.resolve({ id: 'project-1' }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.message).toBe('Project deleted successfully')
      expect(mockQueryOne).toHaveBeenCalledWith(
        expect.stringContaining('SELECT * FROM portfolio_projects WHERE id = $1'),
        ['project-1']
      )
    })

    it('should return 404 when deleting non-existent project', async () => {
      mockQueryOne.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/projects/non-existent', {
        method: 'DELETE',
      })

      const response = await deleteProject(request, { params: Promise.resolve({ id: 'non-existent' }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Project not found')
    })

    it('should handle database errors during deletion', async () => {
      mockQueryOne.mockRejectedValue(new Error('Database connection failed'))

      const request = new NextRequest('http://localhost:3000/api/projects/project-1', {
        method: 'DELETE',
      })

      const response = await deleteProject(request, { params: Promise.resolve({ id: 'project-1' }) })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Failed to delete project')
    })
  })
})
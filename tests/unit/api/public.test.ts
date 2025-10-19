import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from '@/app/api/public/projects/route'
import { GET as getProject, GET as getProjectSlug } from '@/app/api/public/projects/[id]/route'
import { GET as getProjectBySlug } from '@/app/api/public/projects/slug/[slug]/route'
import { GET as searchProjects } from '@/app/api/public/projects/search/route'
import { query, queryOne } from '@/lib/db'
import { PortfolioProject } from '@/types'

// Mock the database functions
vi.mock('@/lib/db', () => ({
  query: vi.fn(),
  queryOne: vi.fn(),
}))

const mockQuery = vi.mocked(query)
const mockQueryOne = vi.mocked(queryOne)

describe('/api/public/* API Endpoints', () => {
  const mockProject: PortfolioProject = {
    id: 'project-1',
    title: 'Sample Portfolio Project',
    overview: 'This is a sample project for testing',
    category: 'web-app',
    technologies: ['React', 'TypeScript', 'Next.js'],
    media_files: [],
    links: [
      { title: 'GitHub', url: 'https://github.com/example/project', type: 'github' },
      { title: 'Live Demo', url: 'https://demo.example.com', type: 'demo' }
    ],
    video_embeds: [
      { title: 'Demo Video', url: 'https://youtube.com/watch?v=123' }
    ],
    content_embedding: [],
    is_published: true,
    sort_order: 1,
    created_at: '2024-01-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('GET /api/public/projects', () => {
    it('should return only published projects', async () => {
      const mockProjects = [mockProject]

      mockQuery.mockResolvedValue(mockProjects)

      const request = new NextRequest('http://localhost:3000/api/public/projects')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual(mockProjects)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE is_published = true'),
        []
      )
    })

    it('should filter projects by category', async () => {
      const mockProjects = [mockProject]

      mockQuery.mockResolvedValue(mockProjects)

      const request = new NextRequest('http://localhost:3000/api/public/projects?category=web-app')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE is_published = true AND category = $1'),
        ['web-app']
      )
    })

    it('should filter projects by technology', async () => {
      const mockProjects = [mockProject]

      mockQuery.mockResolvedValue(mockProjects)

      const request = new NextRequest('http://localhost:3000/api/public/projects?technology=React')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE is_published = true AND $1 = ANY(technologies)'),
        ['React']
      )
    })

    it('should limit and offset results', async () => {
      const mockProjects = [mockProject]

      mockQuery.mockResolvedValue(mockProjects)

      const request = new NextRequest('http://localhost:3000/api/public/projects?limit=10&offset=5')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('LIMIT $1 OFFSET $2'),
        expect.arrayContaining([10, 5])
      )
    })

    it('should handle database errors', async () => {
      mockQuery.mockRejectedValue(new Error('Database connection failed'))

      const request = new NextRequest('http://localhost:3000/api/public/projects')
      const response = await GET(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Failed to fetch projects')
    })
  })

  describe('GET /api/public/projects/[id]', () => {
    it('should return a specific published project', async () => {
      mockQueryOne.mockResolvedValue(mockProject)

      const request = new NextRequest('http://localhost:3000/api/public/projects/project-1')
      const response = await getProject(request, { params: Promise.resolve({ id: 'project-1' }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual(mockProject)
      expect(mockQueryOne).toHaveBeenCalledWith(
        expect.stringContaining('WHERE id = $1 AND is_published = true'),
        ['project-1']
      )
    })

    it('should return 404 for non-existent project', async () => {
      mockQueryOne.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/public/projects/non-existent')
      const response = await getProject(request, { params: Promise.resolve({ id: 'non-existent' }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Project not found')
    })

    it('should return 404 for unpublished projects', async () => {
      const unpublishedProject = { ...mockProject, is_published: false }
      mockQueryOne.mockResolvedValue(unpublishedProject)

      const request = new NextRequest('http://localhost:3000/api/public/projects/unpublished-project')
      const response = await getProject(request, { params: Promise.resolve({ id: 'unpublished-project' }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Project not found')
    })

    it('should handle invalid project ID format', async () => {
      const request = new NextRequest('http://localhost:3000/api/public/projects/invalid-id')
      const response = await getProject(request, { params: Promise.resolve({ id: 'invalid-id' }) })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error?.message).toContain('Invalid project ID')
    })
  })

  describe('GET /api/public/projects/slug/[slug]', () => {
    it('should return a project by slug', async () => {
      mockQueryOne.mockResolvedValue(mockProject)

      const request = new NextRequest('http://localhost:3000/api/public/projects/slug/sample-portfolio-project')
      const response = await getProjectBySlug(request, { params: Promise.resolve({ slug: 'sample-portfolio-project' }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual(mockProject)
      expect(mockQueryOne).toHaveBeenCalledWith(
        expect.stringContaining('WHERE LOWER(title) = LOWER($1) AND is_published = true'),
        ['Sample Portfolio Project']
      )
    })

    it('should return 404 for non-existent slug', async () => {
      mockQueryOne.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/public/projects/slug/non-existent-project')
      const response = await getProjectBySlug(request, { params: Promise.resolve({ slug: 'non-existent-project' }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Project not found')
    })

    it('should handle special characters in slug', async () => {
      mockQueryOne.mockResolvedValue(mockProject)

      const request = new NextRequest('http://localhost:3000/api/public/projects/slug/project-with-special-chars')
      const response = await getProjectBySlug(request, { params: Promise.resolve({ slug: 'project-with-special-chars' }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockQueryOne).toHaveBeenCalledWith(
        expect.stringContaining('WHERE LOWER(title) = LOWER($1) AND is_published = true'),
        ['Project with special chars']
      )
    })
  })

  describe('GET /api/public/projects/search', () => {
    it('should search projects by query', async () => {
      const searchResults = [mockProject]

      mockQuery.mockResolvedValue(searchResults)

      const request = new NextRequest('http://localhost:3000/api/public/projects/search?q=React')
      const response = await searchProjects(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual(searchResults)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE is_published = true AND (title ILIKE $1 OR overview ILIKE $1)'),
        ['%React%']
      )
    })

    it('should validate search query parameter', async () => {
      const request = new NextRequest('http://localhost:3000/api/public/projects/search')
      const response = await searchProjects(request)
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Search query is required')
    })

    it('should limit search results', async () => {
      const searchResults = [mockProject]

      mockQuery.mockResolvedValue(searchResults)

      const request = new NextRequest('http://localhost:3000/api/public/projects/search?q=React&limit=5')
      const response = await searchProjects(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('LIMIT $1'),
        ['%React%', 5]
      )
    })

    it('should filter search results by category', async () => {
      const searchResults = [mockProject]

      mockQuery.mockResolvedValue(searchResults)

      const request = new NextRequest('http://localhost:3000/api/public/projects/search?q=React&category=web-app')
      const response = await searchProjects(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE is_published = true AND category = $1 AND (title ILIKE $2 OR overview ILIKE $2)'),
        ['web-app', '%React%']
      )
    })

    it('should handle empty search results', async () => {
      mockQuery.mockResolvedValue([])

      const request = new NextRequest('http://localhost:3000/api/public/projects/search?q=nonexistent')
      const response = await searchProjects(request)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual([])
    })

    it('should handle database errors during search', async () => {
      mockQuery.mockRejectedValue(new Error('Database search failed'))

      const request = new NextRequest('http://localhost:3000/api/public/projects/search?q=React')
      const response = await searchProjects(request)
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Failed to search projects')
    })
  })

  describe('GET /api/public/projects/[id]/related', () => {
    it('should return related projects', async () => {
      const relatedProjects = [mockProject]

      mockQuery.mockResolvedValue(relatedProjects)

      const request = new NextRequest('http://localhost:3000/api/public/projects/project-1/related')
      const response = await getProjectSlug(request, { params: Promise.resolve({ id: 'project-1' }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual(relatedProjects)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE id != $1 AND is_published = true AND'),
        ['project-1']
      )
    })

    it('should limit related projects count', async () => {
      const relatedProjects = [mockProject]

      mockQuery.mockResolvedValue(relatedProjects)

      const request = new NextRequest('http://localhost:3000/api/public/projects/project-1/related?limit=3')
      const response = await getProjectSlug(request, { params: Promise.resolve({ id: 'project-1' }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('LIMIT $1'),
        ['project-1', 3]
      )
    })

    it('should return empty array when no related projects found', async () => {
      mockQuery.mockResolvedValue([])

      const request = new NextRequest('http://localhost:3000/api/public/projects/project-1/related')
      const response = await getProjectSlug(request, { params: Promise.resolve({ id: 'project-1' }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual([])
    })
  })
})
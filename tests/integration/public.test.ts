import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest'
import { query, queryOne } from '@/lib/db'
import { PortfolioProject } from '@/types'

describe('Public API Integration Tests', () => {
  let createdProjectIds: string[] = []

  beforeAll(async () => {
    // Ensure test database is clean
    await query('DELETE FROM portfolio_projects WHERE title LIKE $1', ['Test Public Project%'])
  })

  beforeEach(async () => {
    // Clean up before each test
    await query('DELETE FROM portfolio_projects WHERE title LIKE $1', ['Test Public Project%'])
    createdProjectIds = []
  })

  afterEach(async () => {
    // Clean up created projects
    for (const id of createdProjectIds) {
      try {
        await query('DELETE FROM portfolio_projects WHERE id = $1', [id])
      } catch (error) {
        console.error('Failed to cleanup test project:', error)
      }
    }
  })

  afterAll(async () => {
    // Final cleanup
    await query('DELETE FROM portfolio_projects WHERE title LIKE $1', ['Test Public Project%'])
  })

  const createTestProject = async (overrides: Partial<any> = {}) => {
    const projectData = {
      title: 'Test Public Project',
      overview: 'This is a test project for public API integration testing',
      category: 'web-app',
      technologies: ['React', 'TypeScript', 'Next.js'],
      links: [
        { title: 'GitHub', url: 'https://github.com/example/project', type: 'github' },
        { title: 'Live Demo', url: 'https://demo.example.com', type: 'demo' }
      ],
      video_embeds: [
        { title: 'Demo Video', url: 'https://youtube.com/watch?v=123' }
      ],
      media_files: ['https://example.com/image1.jpg', 'https://example.com/image2.jpg'],
      is_published: true,
      sort_order: 1,
      ...overrides,
    }

    const result = await queryOne<PortfolioProject>(
      `INSERT INTO portfolio_projects (
        title, overview, category, technologies, links, video_embeds,
        media_files, is_published, sort_order
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        projectData.title,
        projectData.overview,
        projectData.category,
        JSON.stringify(projectData.technologies),
        JSON.stringify(projectData.links),
        JSON.stringify(projectData.video_embeds),
        JSON.stringify(projectData.media_files),
        projectData.is_published,
        projectData.sort_order,
      ]
    )

    if (!result) {
      throw new Error('Failed to create test project')
    }

    createdProjectIds.push(result.id)
    return result
  }

  describe('GET /api/public/projects', () => {
    it('should return only published projects', async () => {
      // Create one published and one unpublished project
      const publishedProject = await createTestProject({ title: 'Published Test Project', is_published: true })
      const unpublishedProject = await createTestProject({ title: 'Unpublished Test Project', is_published: false })

      const response = await fetch('http://localhost:3000/api/public/projects')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(1)
      expect(data.data[0].id).toBe(publishedProject.id)
      expect(data.data[0].is_published).toBe(true)
    })

    it('should filter projects by category', async () => {
      const webAppProject = await createTestProject({ title: 'Web App Project', category: 'web-app' })
      const mobileAppProject = await createTestProject({ title: 'Mobile App Project', category: 'mobile-app' })

      const response = await fetch('http://localhost:3000/api/public/projects?category=web-app')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(1)
      expect(data.data[0].id).toBe(webAppProject.id)
      expect(data.data[0].category).toBe('web-app')
    })

    it('should filter projects by technology', async () => {
      const reactProject = await createTestProject({
        title: 'React Project',
        technologies: ['React', 'TypeScript', 'Next.js']
      })
      const vueProject = await createTestProject({
        title: 'Vue Project',
        technologies: ['Vue', 'JavaScript', 'Vite']
      })

      const response = await fetch('http://localhost:3000/api/public/projects?technology=React')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(1)
      expect(data.data[0].id).toBe(reactProject.id)
      expect(data.data[0].technologies).toContain('React')
    })

    it('should limit and offset results', async () => {
      // Create multiple projects
      const project1 = await createTestProject({ title: 'Project 1', sort_order: 1 })
      const project2 = await createTestProject({ title: 'Project 2', sort_order: 2 })
      const project3 = await createTestProject({ title: 'Project 3', sort_order: 3 })

      const response = await fetch('http://localhost:3000/api/public/projects?limit=2&offset=1')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(2)
      // Should return projects 2 and 3 (ordered by sort_order)
    })

    it('should handle empty results gracefully', async () => {
      const response = await fetch('http://localhost:3000/api/public/projects')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual([])
      expect(data.meta.count).toBe(0)
    })

    it('should include meta information in response', async () => {
      const project = await createTestProject()

      const response = await fetch('http://localhost:3000/api/public/projects?category=web-app')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.meta).toBeDefined()
      expect(data.meta.count).toBe(1)
      expect(data.meta.category).toBe('web-app')
    })
  })

  describe('GET /api/public/projects/[id]', () => {
    it('should return a published project by ID', async () => {
      const project = await createTestProject()

      const response = await fetch(`http://localhost:3000/api/public/projects/${project.id}`)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(project.id)
      expect(data.data.title).toBe(project.title)
      expect(data.data.is_published).toBe(true)
    })

    it('should return 404 for unpublished project', async () => {
      const unpublishedProject = await createTestProject({ is_published: false })

      const response = await fetch(`http://localhost:3000/api/public/projects/${unpublishedProject.id}`)
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error.message).toBe('Project not found')
    })

    it('should return 404 for non-existent project', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000'

      const response = await fetch(`http://localhost:3000/api/public/projects/${fakeId}`)
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error.message).toBe('Project not found')
    })

    it('should validate project ID format', async () => {
      const response = await fetch('http://localhost:3000/api/public/projects/invalid-id')
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error.message).toContain('Invalid project ID')
    })
  })

  describe('GET /api/public/projects/slug/[slug]', () => {
    it('should return a project by slug', async () => {
      const project = await createTestProject({ title: 'Test Project with Slug' })

      const response = await fetch('http://localhost:3000/api/public/projects/slug/test-project-with-slug')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(project.id)
      expect(data.data.title).toBe(project.title)
    })

    it('should handle special characters in slug', async () => {
      const project = await createTestProject({ title: 'Project with Special Characters & Symbols!' })

      const response = await fetch('http://localhost:3000/api/public/projects/slug/project-with-special-characters-symbols')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(project.id)
    })

    it('should return 404 for non-existent slug', async () => {
      const response = await fetch('http://localhost:3000/api/public/projects/slug/non-existent-project')
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error.message).toBe('Project not found')
    })

    it('should return 404 for unpublished project slug', async () => {
      const unpublishedProject = await createTestProject({
        title: 'Unpublished Slug Project',
        is_published: false
      })

      const response = await fetch('http://localhost:3000/api/public/projects/slug/unpublished-slug-project')
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error.message).toBe('Project not found')
    })
  })

  describe('GET /api/public/projects/search', () => {
    it('should search projects by title', async () => {
      const project1 = await createTestProject({ title: 'React Portfolio Website' })
      const project2 = await createTestProject({ title: 'Vue Dashboard Application' })

      const response = await fetch('http://localhost:3000/api/public/projects/search?q=React')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(1)
      expect(data.data[0].id).toBe(project1.id)
      expect(data.meta.query).toBe('React')
    })

    it('should search projects by overview', async () => {
      const project1 = await createTestProject({
        title: 'Project One',
        overview: 'A portfolio built with React and TypeScript'
      })
      const project2 = await createTestProject({
        title: 'Project Two',
        overview: 'An admin dashboard built with Vue.js'
      })

      const response = await fetch('http://localhost:3000/api/public/projects/search?q=TypeScript')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(1)
      expect(data.data[0].id).toBe(project1.id)
    })

    it('should combine search with category filter', async () => {
      const webAppProject = await createTestProject({
        title: 'React Web App',
        category: 'web-app',
        overview: 'A React application'
      })
      const mobileAppProject = await createTestProject({
        title: 'React Mobile App',
        category: 'mobile-app',
        overview: 'A React Native application'
      })

      const response = await fetch('http://localhost:3000/api/public/projects/search?q=React&category=web-app')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(1)
      expect(data.data[0].id).toBe(webAppProject.id)
    })

    it('should limit search results', async () => {
      await createTestProject({ title: 'React Project 1' })
      await createTestProject({ title: 'React Project 2' })
      await createTestProject({ title: 'React Project 3' })

      const response = await fetch('http://localhost:3000/api/public/projects/search?q=React&limit=2')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.length).toBeLessThanOrEqual(2)
    })

    it('should validate search query parameter', async () => {
      const response = await fetch('http://localhost:3000/api/public/projects/search')
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error.message).toBe('Search query is required')
    })

    it('should handle empty search results', async () => {
      await createTestProject({ title: 'React Project' })

      const response = await fetch('http://localhost:3000/api/public/projects/search?q=Nonexistent')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual([])
      expect(data.meta.count).toBe(0)
    })

    it('should trim whitespace from search query', async () => {
      const project = await createTestProject({ title: 'React Project' })

      const response = await fetch('http://localhost:3000/api/public/projects/search?q=%20React%20%20')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(1)
      expect(data.meta.query).toBe('React')
    })
  })

  describe('GET /api/public/projects/[id]/related', () => {
    it('should return related projects by category', async () => {
      const mainProject = await createTestProject({
        title: 'Main Project',
        category: 'web-app',
        technologies: ['React', 'TypeScript']
      })
      const relatedProject = await createTestProject({
        title: 'Related Web App',
        category: 'web-app',
        technologies: ['Vue', 'JavaScript']
      })
      const unrelatedProject = await createTestProject({
        title: 'Unrelated Mobile App',
        category: 'mobile-app',
        technologies: ['React Native', 'TypeScript']
      })

      const response = await fetch(`http://localhost:3000/api/public/projects/${mainProject.id}/related`)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.length).toBeGreaterThan(0)
      // Should include the related web app project
      const relatedIds = data.data.map((p: any) => p.id)
      expect(relatedIds).toContain(relatedProject.id)
      // Should not include the main project itself
      expect(relatedIds).not.toContain(mainProject.id)
    })

    it('should return related projects by technology', async () => {
      const mainProject = await createTestProject({
        title: 'Main Project',
        category: 'web-app',
        technologies: ['React', 'TypeScript', 'Next.js']
      })
      const relatedProject = await createTestProject({
        title: 'Related React App',
        category: 'mobile-app',
        technologies: ['React', 'TypeScript']
      })

      const response = await fetch(`http://localhost:3000/api/public/projects/${mainProject.id}/related`)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.length).toBeGreaterThan(0)
    })

    it('should limit related projects count', async () => {
      const mainProject = await createTestProject({ title: 'Main Project', category: 'web-app' })

      // Create several related projects
      await createTestProject({ title: 'Related Project 1', category: 'web-app' })
      await createTestProject({ title: 'Related Project 2', category: 'web-app' })
      await createTestProject({ title: 'Related Project 3', category: 'web-app' })
      await createTestProject({ title: 'Related Project 4', category: 'web-app' })

      const response = await fetch(`http://localhost:3000/api/public/projects/${mainProject.id}/related?limit=2`)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.length).toBeLessThanOrEqual(2)
    })

    it('should return 404 for non-existent project', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000'

      const response = await fetch(`http://localhost:3000/api/public/projects/${fakeId}/related`)
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error.message).toBe('Project not found')
    })

    it('should return empty array when no related projects exist', async () => {
      const mainProject = await createTestProject({ title: 'Lonely Project', category: 'web-app' })

      const response = await fetch(`http://localhost:3000/api/public/projects/${mainProject.id}/related`)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual([])
      expect(data.meta.count).toBe(0)
    })

    it('should include meta information', async () => {
      const mainProject = await createTestProject({ title: 'Main Project', category: 'web-app' })
      await createTestProject({ title: 'Related Project', category: 'web-app' })

      const response = await fetch(`http://localhost:3000/api/public/projects/${mainProject.id}/related`)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.meta).toBeDefined()
      expect(data.meta.projectId).toBe(mainProject.id)
      expect(data.meta.count).toBeGreaterThan(0)
    })
  })
})
import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest'
import { query, queryOne } from '@/lib/db'
import { PortfolioProject } from '@/types'

describe('Projects API Integration Tests', () => {
  let createdProjectIds: string[] = []

  beforeAll(async () => {
    // Ensure test database is clean
    await query('DELETE FROM portfolio_projects WHERE title LIKE $1', ['Test Project%'])
  })

  beforeEach(async () => {
    // Clean up before each test
    await query('DELETE FROM portfolio_projects WHERE title LIKE $1', ['Test Project%'])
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
    await query('DELETE FROM portfolio_projects WHERE title LIKE $1', ['Test Project%'])
  })

  const createTestProject = async (overrides: Partial<any> = {}) => {
    const projectData = {
      title: 'Test Project Integration',
      overview: 'This is a test project for integration testing',
      category: 'web-app',
      technologies: ['React', 'TypeScript', 'Next.js'],
      links: [
        { title: 'GitHub', url: 'https://github.com/example/project', type: 'github' },
        { title: 'Live Demo', url: 'https://demo.example.com', type: 'demo' }
      ],
      video_embeds: [
        { title: 'Demo Video', url: 'https://youtube.com/watch?v=123' }
      ],
      is_published: true,
      sort_order: 1,
      ...overrides,
    }

    const response = await fetch('http://localhost:3000/api/projects', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(projectData),
    })

    if (!response.ok) {
      throw new Error(`Failed to create test project: ${response.statusText}`)
    }

    const data = await response.json()
    if (!data.success) {
      throw new Error(`Failed to create test project: ${data.error?.message}`)
    }

    createdProjectIds.push(data.data.id)
    return data.data
  }

  describe('GET /api/projects', () => {
    it('should return empty list when no projects exist', async () => {
      const response = await fetch('http://localhost:3000/api/projects')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual([])
    })

    it('should return all projects', async () => {
      const project1 = await createTestProject({ title: 'Test Project 1', sort_order: 2 })
      const project2 = await createTestProject({ title: 'Test Project 2', sort_order: 1 })

      const response = await fetch('http://localhost:3000/api/projects')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(2)
      expect(data.data[0].title).toBe('Test Project 2') // sort_order 1 comes first
      expect(data.data[1].title).toBe('Test Project 1') // sort_order 2 comes second
    })

    it('should filter published projects', async () => {
      await createTestProject({ title: 'Published Project', is_published: true })
      await createTestProject({ title: 'Draft Project', is_published: false })

      const publishedResponse = await fetch('http://localhost:3000/api/projects?published=true')
      const publishedData = await publishedResponse.json()

      expect(publishedResponse.status).toBe(200)
      expect(publishedData.success).toBe(true)
      expect(publishedData.data).toHaveLength(1)
      expect(publishedData.data[0].title).toBe('Published Project')
      expect(publishedData.data[0].is_published).toBe(true)

      const draftResponse = await fetch('http://localhost:3000/api/projects?published=false')
      const draftData = await draftResponse.json()

      expect(draftResponse.status).toBe(200)
      expect(draftData.success).toBe(true)
      expect(draftData.data).toHaveLength(1)
      expect(draftData.data[0].title).toBe('Draft Project')
      expect(draftData.data[0].is_published).toBe(false)
    })

    it('should filter by category', async () => {
      await createTestProject({ title: 'Web App', category: 'web-app' })
      await createTestProject({ title: 'Mobile App', category: 'mobile-app' })

      const response = await fetch('http://localhost:3000/api/projects?category=web-app')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(1)
      expect(data.data[0].title).toBe('Web App')
      expect(data.data[0].category).toBe('web-app')
    })

    it('should search projects', async () => {
      await createTestProject({ title: 'React Portfolio', overview: 'A portfolio built with React' })
      await createTestProject({ title: 'Vue Dashboard', overview: 'A dashboard built with Vue' })

      const response = await fetch('http://localhost:3000/api/projects?search=React')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(1)
      expect(data.data[0].title).toBe('React Portfolio')
    })

    it('should limit and offset results', async () => {
      await createTestProject({ title: 'Project 1', sort_order: 1 })
      await createTestProject({ title: 'Project 2', sort_order: 2 })
      await createTestProject({ title: 'Project 3', sort_order: 3 })

      const response = await fetch('http://localhost:3000/api/projects?limit=2&offset=1')
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toHaveLength(2)
      expect(data.data[0].title).toBe('Project 2')
      expect(data.data[1].title).toBe('Project 3')
    })
  })

  describe('POST /api/projects', () => {
    it('should create a new project', async () => {
      const projectData = {
        title: 'New Test Project',
        overview: 'This is a new test project',
        category: 'web-app',
        technologies: ['React', 'TypeScript'],
        links: [{ title: 'GitHub', url: 'https://github.com/example', type: 'github' }],
        video_embeds: [],
        is_published: false,
        sort_order: 1,
      }

      const response = await fetch('http://localhost:3000/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(projectData),
      })

      expect(response.status).toBe(201)

      const data = await response.json()
      expect(data.success).toBe(true)
      expect(data.data.title).toBe(projectData.title)
      expect(data.data.overview).toBe(projectData.overview)
      expect(data.data.category).toBe(projectData.category)
      expect(data.data.technologies).toEqual(projectData.technologies)
      expect(data.data.is_published).toBe(projectData.is_published)
      expect(data.data.sort_order).toBe(projectData.sort_order)
      expect(data.data.id).toBeDefined()
      expect(data.data.created_at).toBeDefined()
      expect(data.data.updated_at).toBeDefined()

      createdProjectIds.push(data.data.id)
    })

    it('should validate required fields', async () => {
      const invalidData = {
        title: '',
        overview: 'Test overview',
        category: 'web-app',
        technologies: ['React'],
        is_published: false,
        sort_order: 1,
      }

      const response = await fetch('http://localhost:3000/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidData),
      })

      expect(response.status).toBe(400)

      const data = await response.json()
      expect(data.success).toBe(false)
      expect(data.error?.message).toContain('Title is required')
    })

    it('should validate category enum', async () => {
      const invalidData = {
        title: 'Test Project',
        overview: 'Test overview',
        category: 'invalid-category',
        technologies: ['React'],
        is_published: false,
        sort_order: 1,
      }

      const response = await fetch('http://localhost:3000/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidData),
      })

      expect(response.status).toBe(400)

      const data = await response.json()
      expect(data.success).toBe(false)
      expect(data.error?.message).toContain('Invalid category')
    })
  })

  describe('GET /api/projects/[id]', () => {
    it('should return a specific project', async () => {
      const createdProject = await createTestProject()

      const response = await fetch(`http://localhost:3000/api/projects/${createdProject.id}`)
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(createdProject.id)
      expect(data.data.title).toBe(createdProject.title)
    })

    it('should return 404 for non-existent project', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000'

      const response = await fetch(`http://localhost:3000/api/projects/${fakeId}`)
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Project not found')
    })

    it('should return 400 for invalid project ID', async () => {
      const response = await fetch('http://localhost:3000/api/projects/invalid-id')
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error?.message).toContain('Invalid project ID')
    })
  })

  describe('PUT /api/projects/[id]', () => {
    it('should update an existing project', async () => {
      const createdProject = await createTestProject()

      const updateData = {
        title: 'Updated Project Title',
        overview: 'Updated overview',
        category: 'mobile-app',
        technologies: ['React Native', 'TypeScript'],
        is_published: true,
        sort_order: 5,
      }

      const response = await fetch(`http://localhost:3000/api/projects/${createdProject.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      })

      expect(response.status).toBe(200)

      const data = await response.json()
      expect(data.success).toBe(true)
      expect(data.data.id).toBe(createdProject.id)
      expect(data.data.title).toBe(updateData.title)
      expect(data.data.overview).toBe(updateData.overview)
      expect(data.data.category).toBe(updateData.category)
      expect(data.data.technologies).toEqual(updateData.technologies)
      expect(data.data.is_published).toBe(updateData.is_published)
      expect(data.data.sort_order).toBe(updateData.sort_order)
      expect(data.data.updated_at).not.toBe(createdProject.updated_at)
    })

    it('should return 404 when updating non-existent project', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000'
      const updateData = { title: 'Updated Title' }

      const response = await fetch(`http://localhost:3000/api/projects/${fakeId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      })

      expect(response.status).toBe(404)

      const data = await response.json()
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Project not found')
    })

    it('should validate update data', async () => {
      const createdProject = await createTestProject()

      const invalidUpdateData = {
        title: '', // Invalid: empty title
        overview: 'Updated overview',
      }

      const response = await fetch(`http://localhost:3000/api/projects/${createdProject.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidUpdateData),
      })

      expect(response.status).toBe(400)

      const data = await response.json()
      expect(data.success).toBe(false)
      expect(data.error?.message).toContain('Title is required')
    })
  })

  describe('DELETE /api/projects/[id]', () => {
    it('should delete an existing project', async () => {
      const createdProject = await createTestProject()

      const deleteResponse = await fetch(`http://localhost:3000/api/projects/${createdProject.id}`, {
        method: 'DELETE',
      })

      expect(deleteResponse.status).toBe(200)

      const deleteData = await deleteResponse.json()
      expect(deleteData.success).toBe(true)
      expect(deleteData.message).toBe('Project deleted successfully')

      // Verify project is deleted
      const getResponse = await fetch(`http://localhost:3000/api/projects/${createdProject.id}`)
      expect(getResponse.status).toBe(404)

      // Remove from cleanup list since we already deleted it
      const index = createdProjectIds.indexOf(createdProject.id)
      if (index > -1) {
        createdProjectIds.splice(index, 1)
      }
    })

    it('should return 404 when deleting non-existent project', async () => {
      const fakeId = '00000000-0000-0000-0000-000000000000'

      const response = await fetch(`http://localhost:3000/api/projects/${fakeId}`, {
        method: 'DELETE',
      })

      expect(response.status).toBe(404)

      const data = await response.json()
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Project not found')
    })
  })

  describe('PUT /api/projects/reorder', () => {
    it('should reorder projects', async () => {
      const project1 = await createTestProject({ title: 'Project 1', sort_order: 1 })
      const project2 = await createTestProject({ title: 'Project 2', sort_order: 2 })
      const project3 = await createTestProject({ title: 'Project 3', sort_order: 3 })

      const reorderData = {
        updates: [
          { id: project1.id, sort_order: 2 },
          { id: project2.id, sort_order: 3 },
          { id: project3.id, sort_order: 1 },
        ],
      }

      const response = await fetch('http://localhost:3000/api/projects/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(reorderData),
      })

      expect(response.status).toBe(200)

      const data = await response.json()
      expect(data.success).toBe(true)
      expect(data.data.updated).toBe(3)
      expect(data.data.projects).toHaveLength(3)

      // Verify the order is correct
      const orderedProjects = data.data.projects.sort((a: any, b: any) => a.sort_order - b.sort_order)
      expect(orderedProjects[0].title).toBe('Project 3')
      expect(orderedProjects[1].title).toBe('Project 1')
      expect(orderedProjects[2].title).toBe('Project 2')
    })

    it('should validate reorder data', async () => {
      const invalidData = {
        updates: [
          { id: 'invalid-uuid', sort_order: 1 },
        ],
      }

      const response = await fetch('http://localhost:3000/api/projects/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidData),
      })

      expect(response.status).toBe(400)

      const data = await response.json()
      expect(data.success).toBe(false)
      expect(data.error?.message).toContain('Invalid project ID format')
    })

    it('should prevent duplicate sort orders', async () => {
      const project1 = await createTestProject({ title: 'Project 1', sort_order: 1 })
      const project2 = await createTestProject({ title: 'Project 2', sort_order: 2 })

      const invalidData = {
        updates: [
          { id: project1.id, sort_order: 1 },
          { id: project2.id, sort_order: 1 }, // Duplicate sort_order
        ],
      }

      const response = await fetch('http://localhost:3000/api/projects/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidData),
      })

      expect(response.status).toBe(400)

      const data = await response.json()
      expect(data.success).toBe(false)
      expect(data.error?.message).toContain('Duplicate sort_order values')
    })
  })
})
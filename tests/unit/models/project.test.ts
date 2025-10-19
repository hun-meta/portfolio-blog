import { describe, it, expect, beforeEach, beforeAll, afterEach } from 'vitest'
import { query, transaction } from '@/lib/db'
import { PortfolioProject } from '@/types'

describe('PortfolioProject Model', () => {
  let testProjectId: string

  beforeAll(async () => {
    // Ensure test database is clean
    await query('DELETE FROM portfolio_projects WHERE title LIKE $1', ['Test Project%'])
  })

  beforeEach(async () => {
    // Clean up before each test
    await query('DELETE FROM portfolio_projects WHERE title LIKE $1', ['Test Project%'])
  })

  afterEach(async () => {
    // Clean up after each test
    await query('DELETE FROM portfolio_projects WHERE title LIKE $1', ['Test Project%'])
  })

  it('should create a new portfolio project', async () => {
    const projectData = {
      title: 'Test Project 1',
      overview: 'This is a test project for unit testing',
      category: 'web-app' as const,
      technologies: ['React', 'TypeScript', 'Next.js'],
      is_published: true,
      sort_order: 1,
    }

    const result = await queryOne<PortfolioProject>(
      `INSERT INTO portfolio_projects (title, overview, category, technologies, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        projectData.title,
        projectData.overview,
        projectData.category,
        projectData.technologies,
        projectData.is_published,
        projectData.sort_order,
      ]
    )

    expect(result).toBeDefined()
    expect(result?.title).toBe(projectData.title)
    expect(result?.overview).toBe(projectData.overview)
    expect(result?.category).toBe(projectData.category)
    expect(result?.technologies).toEqual(projectData.technologies)
    expect(result?.is_published).toBe(projectData.is_published)
    expect(result?.sort_order).toBe(projectData.sort_order)
    expect(result?.id).toBeDefined()
    expect(result?.created_at).toBeDefined()
    expect(result?.updated_at).toBeDefined()
  })

  it('should retrieve a portfolio project by ID', async () => {
    // First create a project
    const createdProject = await queryOne<PortfolioProject>(
      `INSERT INTO portfolio_projects (title, overview, category, technologies, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      ['Test Project 2', 'Test overview', 'web-app', ['React'], true, 1]
    )

    expect(createdProject).toBeDefined()

    // Retrieve the project
    const retrievedProject = await queryOne<PortfolioProject>(
      'SELECT * FROM portfolio_projects WHERE id = $1',
      [createdProject?.id]
    )

    expect(retrievedProject).toBeDefined()
    expect(retrievedProject?.id).toBe(createdProject?.id)
    expect(retrievedProject?.title).toBe('Test Project 2')
  })

  it('should update an existing portfolio project', async () => {
    // Create a project
    const createdProject = await queryOne<PortfolioProject>(
      `INSERT INTO portfolio_projects (title, overview, category, technologies, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      ['Test Project 3', 'Original overview', 'web-app', ['React'], false, 1]
    )

    expect(createdProject).toBeDefined()

    // Update the project
    const updatedProject = await queryOne<PortfolioProject>(
      `UPDATE portfolio_projects
       SET overview = $1, is_published = $2, updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      ['Updated overview', true, createdProject?.id]
    )

    expect(updatedProject).toBeDefined()
    expect(updatedProject?.overview).toBe('Updated overview')
    expect(updatedProject?.is_published).toBe(true)
    expect(updatedProject?.updated_at).not.toBe(createdProject?.updated_at)
  })

  it('should delete a portfolio project', async () => {
    // Create a project
    const createdProject = await queryOne<PortfolioProject>(
      `INSERT INTO portfolio_projects (title, overview, category, technologies, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      ['Test Project 4', 'Test overview', 'web-app', ['React'], false, 1]
    )

    expect(createdProject).toBeDefined()
    const projectId = createdProject?.id

    // Delete the project
    await query('DELETE FROM portfolio_projects WHERE id = $1', [projectId])

    // Verify it's deleted
    const deletedProject = await queryOne<PortfolioProject>(
      'SELECT * FROM portfolio_projects WHERE id = $1',
      [projectId]
    )

    expect(deletedProject).toBeNull()
  })

  it('should handle invalid category values', async () => {
    const invalidCategory = 'invalid-category'

    try {
      await query(
        `INSERT INTO portfolio_projects (title, overview, category, technologies, is_published, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        ['Test Project', 'Test overview', invalidCategory, ['React'], true, 1]
      )
      // If we reach here, the test should fail
      expect(true).toBe(false)
    } catch (error: any) {
      expect(error.message).toContain('check constraint')
    }
  })

  it('should validate required fields', async () => {
    try {
      await query(
        `INSERT INTO portfolio_projects (title, overview, category, technologies, is_published, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        ['', '', 'web-app', ['React'], true, 1]
      )
      // If we reach here, the test should fail
      expect(true).toBe(false)
    } catch (error: any) {
      expect(error.message).toContain('check constraint')
    }
  })

  it('should handle empty technologies array', async () => {
    const project = await queryOne<PortfolioProject>(
      `INSERT INTO portfolio_projects (title, overview, category, technologies, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      ['Test Project', 'Test overview', 'web-app', [], false, 1]
    )

    expect(project).toBeDefined()
    expect(project?.technologies).toEqual([])
  })

  it('should sort projects by sort_order correctly', async () => {
    // Create multiple projects with different sort orders
    await query(
      `INSERT INTO portfolio_projects (title, overview, category, technologies, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      ['Project A', 'Overview A', 'web-app', ['React'], true, 3]
    )

    await query(
      `INSERT INTO portfolio_projects (title, overview, category, technologies, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      ['Project B', 'Overview B', 'mobile-app', ['React Native'], true, 1]
    )

    await query(
      `INSERT INTO portfolio_projects (title, overview, category, technologies, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      ['Project C', 'Overview C', 'api', ['Express'], true, 2]
    )

    const projects = await query<PortfolioProject>(
      'SELECT * FROM portfolio_projects ORDER BY sort_order ASC'
    )

    expect(projects).toHaveLength(3)
    expect(projects[0]?.title).toBe('Project B') // sort_order 1
    expect(projects[1]?.title).toBe('Project C') // sort_order 2
    expect(projects[2]?.title).toBe('Project A') // sort_order 3
  })

  it('should filter projects by publication status', async () => {
    // Create published and unpublished projects
    await query(
      `INSERT INTO portfolio_projects (title, overview, category, technologies, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      ['Published Project', 'Published overview', 'web-app', ['React'], true, 1]
    )

    await query(
      `INSERT INTO portfolio_projects (title, overview, category, technologies, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      ['Draft Project', 'Draft overview', 'web-app', ['React'], false, 2]
    )

    const publishedProjects = await query<PortfolioProject>(
      'SELECT * FROM portfolio_projects WHERE is_published = true ORDER BY sort_order ASC'
    )

    const draftProjects = await query<PortfolioProject>(
      'SELECT * FROM portfolio_projects WHERE is_published = false ORDER BY sort_order ASC'
    )

    expect(publishedProjects).toHaveLength(1)
    expect(publishedProjects[0]?.title).toBe('Published Project')
    expect(publishedProjects[0]?.is_published).toBe(true)

    expect(draftProjects).toHaveLength(1)
    expect(draftProjects[0]?.title).toBe('Draft Project')
    expect(draftProjects[0]?.is_published).toBe(false)
  })
})
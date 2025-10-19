import { query, queryOne, transaction } from '@/lib/db'
import { PortfolioProject, ProjectFormData, ProjectLink, VideoEmbed } from '@/types'
import { generateProjectSlug } from '@/lib/config'

export class ProjectModel {
  /**
   * Create a new portfolio project
   */
  static async create(data: ProjectFormData): Promise<PortfolioProject> {
    const slug = generateProjectSlug(data.title)

    const result = await queryOne<PortfolioProject>(
      `INSERT INTO portfolio_projects (
        title, overview, category, technologies, links, video_embeds,
        is_published, sort_order
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        data.title,
        data.overview,
        data.category,
        data.technologies,
        JSON.stringify(data.links || []),
        JSON.stringify(data.video_embeds || []),
        data.is_published,
        data.sort_order,
      ]
    )

    if (!result) {
      throw new Error('Failed to create project')
    }

    return result
  }

  /**
   * Get all projects, optionally filtered
   */
  static async findAll(filters: {
    published?: boolean
    category?: string
    limit?: number
    offset?: number
    search?: string
  } = {}): Promise<PortfolioProject[]> {
    let queryText = `
      SELECT * FROM portfolio_projects
      WHERE 1=1
    `
    const queryParams: any[] = []
    let paramIndex = 1

    // Add filters
    if (filters.published !== undefined) {
      queryText += ` AND is_published = $${paramIndex}`
      queryParams.push(filters.published)
      paramIndex++
    }

    if (filters.category) {
      queryText += ` AND category = $${paramIndex}`
      queryParams.push(filters.category)
      paramIndex++
    }

    if (filters.search) {
      queryText += ` AND (
        title ILIKE $${paramIndex} OR
        overview ILIKE $${paramIndex} OR
        technologies::text ILIKE $${paramIndex}
      )`
      queryParams.push(`%${filters.search}%`)
      paramIndex++
    }

    // Add ordering and pagination
    queryText += ` ORDER BY sort_order ASC, created_at DESC`

    if (filters.limit) {
      queryText += ` LIMIT $${paramIndex}`
      queryParams.push(filters.limit)
      paramIndex++

      if (filters.offset) {
        queryText += ` OFFSET $${paramIndex}`
        queryParams.push(filters.offset)
      }
    }

    return query<PortfolioProject>(queryText, queryParams)
  }

  /**
   * Get a project by ID
   */
  static async findById(id: string): Promise<PortfolioProject | null> {
    return queryOne<PortfolioProject>(
      'SELECT * FROM portfolio_projects WHERE id = $1',
      [id]
    )
  }

  /**
   * Get a project by slug (derived from title)
   */
  static async findBySlug(slug: string): Promise<PortfolioProject | null> {
    return queryOne<PortfolioProject>(
      'SELECT * FROM portfolio_projects WHERE LOWER(title) = LOWER($1)',
      [slug.replace(/-/g, ' ')]
    )
  }

  /**
   * Update an existing project
   */
  static async update(id: string, data: Partial<ProjectFormData>): Promise<PortfolioProject> {
    const updateFields: string[] = []
    const updateValues: any[] = []
    let paramIndex = 1

    // Build dynamic update query
    if (data.title !== undefined) {
      updateFields.push(`title = $${paramIndex}`)
      updateValues.push(data.title)
      paramIndex++
    }

    if (data.overview !== undefined) {
      updateFields.push(`overview = $${paramIndex}`)
      updateValues.push(data.overview)
      paramIndex++
    }

    if (data.category !== undefined) {
      updateFields.push(`category = $${paramIndex}`)
      updateValues.push(data.category)
      paramIndex++
    }

    if (data.technologies !== undefined) {
      updateFields.push(`technologies = $${paramIndex}`)
      updateValues.push(data.technologies)
      paramIndex++
    }

    if (data.links !== undefined) {
      updateFields.push(`links = $${paramIndex}`)
      updateValues.push(JSON.stringify(data.links))
      paramIndex++
    }

    if (data.video_embeds !== undefined) {
      updateFields.push(`video_embeds = $${paramIndex}`)
      updateValues.push(JSON.stringify(data.video_embeds))
      paramIndex++
    }

    if (data.is_published !== undefined) {
      updateFields.push(`is_published = $${paramIndex}`)
      updateValues.push(data.is_published)
      paramIndex++
    }

    if (data.sort_order !== undefined) {
      updateFields.push(`sort_order = $${paramIndex}`)
      updateValues.push(data.sort_order)
      paramIndex++
    }

    if (updateFields.length === 0) {
      throw new Error('No fields to update')
    }

    // Add updated_at timestamp
    updateFields.push(`updated_at = NOW()`)
    updateValues.push(id)

    const result = await queryOne<PortfolioProject>(
      `UPDATE portfolio_projects
       SET ${updateFields.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING *`,
      updateValues
    )

    if (!result) {
      throw new Error('Project not found')
    }

    return result
  }

  /**
   * Delete a project and all associated data
   */
  static async delete(id: string): Promise<void> {
    await transaction(async (client) => {
      // Delete associated media assets (handled by cascade)
      // Delete associated documents (handled by cascade)
      // Delete associated comments (handled by cascade)

      // Delete the project
      const result = await client.query(
        'DELETE FROM portfolio_projects WHERE id = $1',
        [id]
      )

      if (result.rowCount === 0) {
        throw new Error('Project not found')
      }
    })
  }

  /**
   * Get total count of projects with optional filters
   */
  static async count(filters: {
    published?: boolean
    category?: string
    search?: string
  } = {}): Promise<number> {
    let queryText = 'SELECT COUNT(*) FROM portfolio_projects WHERE 1=1'
    const queryParams: any[] = []
    let paramIndex = 1

    if (filters.published !== undefined) {
      queryText += ` AND is_published = $${paramIndex}`
      queryParams.push(filters.published)
      paramIndex++
    }

    if (filters.category) {
      queryText += ` AND category = $${paramIndex}`
      queryParams.push(filters.category)
      paramIndex++
    }

    if (filters.search) {
      queryText += ` AND (
        title ILIKE $${paramIndex} OR
        overview ILIKE $${paramIndex} OR
        technologies::text ILIKE $${paramIndex}
      )`
      queryParams.push(`%${filters.search}%`)
    }

    const result = await queryOne<{ count: string }>(queryText, queryParams)
    return parseInt(result?.count || '0')
  }

  /**
   * Get projects by technology
   */
  static async findByTechnology(technology: string, limit = 10): Promise<PortfolioProject[]> {
    return query<PortfolioProject>(
      `SELECT * FROM portfolio_projects
       WHERE $1 = ANY(technologies) AND is_published = true
       ORDER BY sort_order ASC, created_at DESC
       LIMIT $2`,
      [technology, limit]
    )
  }

  /**
   * Get projects by category
   */
  static async findByCategory(category: string, limit = 20): Promise<PortfolioProject[]> {
    return query<PortfolioProject>(
      `SELECT * FROM portfolio_projects
       WHERE category = $1 AND is_published = true
       ORDER BY sort_order ASC, created_at DESC
       LIMIT $2`,
      [category, limit]
    )
  }

  /**
   * Get related projects based on category and technologies
   */
  static async findRelated(
    projectId: string,
    limit = 6
  ): Promise<PortfolioProject[]> {
    return query<PortfolioProject>(
      `SELECT * FROM portfolio_projects
       WHERE id != $1 AND is_published = true AND (
         category = (SELECT category FROM portfolio_projects WHERE id = $1) OR
         technologies && (SELECT technologies FROM portfolio_projects WHERE id = $1)
       )
       ORDER BY sort_order ASC, created_at DESC
       LIMIT $2`,
      [projectId, limit]
    )
  }

  /**
   * Update sort order for multiple projects
   */
  static async updateSortOrder(updates: { id: string; sort_order: number }[]): Promise<void> {
    await transaction(async (client) => {
      for (const update of updates) {
        await client.query(
          'UPDATE portfolio_projects SET sort_order = $1, updated_at = NOW() WHERE id = $2',
          [update.sort_order, update.id]
        )
      }
    })
  }

  /**
   * Get all unique technologies used across projects
   */
  static async getAllTechnologies(): Promise<string[]> {
    const result = await queryOne<{ technologies: string[] }>(
      `SELECT array_agg(DISTINCT unnest(technologies)) as technologies
       FROM portfolio_projects
       WHERE is_published = true`
    )
    return result?.technologies || []
  }

  /**
   * Get project statistics
   */
  static async getStatistics(): Promise<{
    total: number
    published: number
    by_category: Record<string, number>
    technologies_count: number
  }> {
    const [totalResult, categoryResult, techResult] = await Promise.all([
      queryOne<{ total: string }>('SELECT COUNT(*) as total FROM portfolio_projects'),
      queryOne<{ published: string }>('SELECT COUNT(*) as published FROM portfolio_projects WHERE is_published = true'),
      query<{ category: string; count: string }>(
        `SELECT category, COUNT(*) as count
         FROM portfolio_projects
         GROUP BY category
         ORDER BY count DESC`
      ),
    ])

    const technologies = await this.getAllTechnologies()

    return {
      total: parseInt(totalResult?.total || '0'),
      published: parseInt(publishedResult?.published || '0'),
      by_category: categoryResult?.reduce((acc, row) => {
        acc[row.category] = parseInt(row.count)
        return acc
      }, {} as Record<string, number>) || {},
      technologies_count: technologies.length,
    }
  }

  /**
   * Toggle project publication status
   */
  static async togglePublished(id: string): Promise<PortfolioProject> {
    const result = await queryOne<PortfolioProject>(
      `UPDATE portfolio_projects
       SET is_published = NOT is_published, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id]
    )

    if (!result) {
      throw new Error('Project not found')
    }

    return result
  }

  /**
   * Get recently updated projects
   */
  static async getRecentlyUpdated(days = 7, limit = 10): Promise<PortfolioProject[]> {
    return query<PortfolioProject>(
      `SELECT * FROM portfolio_projects
       WHERE updated_at >= NOW() - INTERVAL '${days} days'
       ORDER BY updated_at DESC
       LIMIT $1`,
      [limit]
    )
  }
}
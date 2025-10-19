import { query, queryOne, transaction } from '@/lib/db'
import { MediaAsset } from '@/types'

export interface CreateMediaAssetData {
  project_id: string
  file_url: string
  file_type: 'image' | 'video' | 'document'
  file_name: string
  file_size: number
  mime_type: string
  s3_key: string
  s3_bucket: string
  s3_region: string
  width?: number
  height?: number
  duration_seconds?: number
  thumbnail_url?: string
  optimized?: boolean
  cdn_url?: string
}

export class MediaModel {
  /**
   * Create a new media asset
   */
  static async create(data: CreateMediaAssetData): Promise<MediaAsset> {
    const result = await queryOne<MediaAsset>(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, width, height, duration_seconds,
        thumbnail_url, optimized, cdn_url
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING *`,
      [
        data.project_id,
        data.file_url,
        data.file_type,
        data.file_name,
        data.file_size,
        data.mime_type,
        data.s3_key,
        data.s3_bucket,
        data.s3_region,
        data.width,
        data.height,
        data.duration_seconds,
        data.thumbnail_url,
        data.optimized || false,
        data.cdn_url,
      ]
    )

    if (!result) {
      throw new Error('Failed to create media asset')
    }

    return result
  }

  /**
   * Get all media assets for a project
   */
  static async findByProject(
    projectId: string,
    filters: {
      file_type?: 'image' | 'video' | 'document'
      limit?: number
      offset?: number
    } = {}
  ): Promise<MediaAsset[]> {
    let queryText = `
      SELECT * FROM media_assets
      WHERE project_id = $1
    `
    const queryParams: any[] = [projectId]
    let paramIndex = 2

    if (filters.file_type) {
      queryText += ` AND file_type = $${paramIndex}`
      queryParams.push(filters.file_type)
      paramIndex++
    }

    queryText += ` ORDER BY created_at ASC`

    if (filters.limit) {
      queryText += ` LIMIT $${paramIndex}`
      queryParams.push(filters.limit)
      paramIndex++

      if (filters.offset) {
        queryText += ` OFFSET $${paramIndex}`
        queryParams.push(filters.offset)
      }
    }

    return query<MediaAsset>(queryText, queryParams)
  }

  /**
   * Get a media asset by ID
   */
  static async findById(id: string): Promise<MediaAsset | null> {
    return queryOne<MediaAsset>(
      'SELECT * FROM media_assets WHERE id = $1',
      [id]
    )
  }

  /**
   * Update a media asset
   */
  static async update(
    id: string,
    data: Partial<CreateMediaAssetData>
  ): Promise<MediaAsset> {
    const updateFields: string[] = []
    const updateValues: any[] = []
    let paramIndex = 1

    // Build dynamic update query
    if (data.file_url !== undefined) {
      updateFields.push(`file_url = $${paramIndex}`)
      updateValues.push(data.file_url)
      paramIndex++
    }

    if (data.width !== undefined) {
      updateFields.push(`width = $${paramIndex}`)
      updateValues.push(data.width)
      paramIndex++
    }

    if (data.height !== undefined) {
      updateFields.push(`height = $${paramIndex}`)
      updateValues.push(data.height)
      paramIndex++
    }

    if (data.duration_seconds !== undefined) {
      updateFields.push(`duration_seconds = $${paramIndex}`)
      updateValues.push(data.duration_seconds)
      paramIndex++
    }

    if (data.thumbnail_url !== undefined) {
      updateFields.push(`thumbnail_url = $${paramIndex}`)
      updateValues.push(data.thumbnail_url)
      paramIndex++
    }

    if (data.optimized !== undefined) {
      updateFields.push(`optimized = $${paramIndex}`)
      updateValues.push(data.optimized)
      paramIndex++
    }

    if (data.cdn_url !== undefined) {
      updateFields.push(`cdn_url = $${paramIndex}`)
      updateValues.push(data.cdn_url)
      paramIndex++
    }

    if (updateFields.length === 0) {
      throw new Error('No fields to update')
    }

    updateValues.push(id)

    const result = await queryOne<MediaAsset>(
      `UPDATE media_assets
       SET ${updateFields.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING *`,
      updateValues
    )

    if (!result) {
      throw new Error('Media asset not found')
    }

    return result
  }

  /**
   * Delete a media asset
   */
  static async delete(id: string): Promise<void> {
    const result = await query(
      'DELETE FROM media_assets WHERE id = $1',
      [id]
    )

    if (result.rowCount === 0) {
      throw new Error('Media asset not found')
    }
  }

  /**
   * Delete all media assets for a project
   */
  static async deleteByProject(projectId: string): Promise<number> {
    const result = await query(
      'DELETE FROM media_assets WHERE project_id = $1',
      [projectId]
    )
    return result.rowCount || 0
  }

  /**
   * Get media assets by type
   */
  static async findByType(
    file_type: 'image' | 'video' | 'document',
    limit = 50
  ): Promise<MediaAsset[]> {
    return query<MediaAsset>(
      `SELECT * FROM media_assets
       WHERE file_type = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [file_type, limit]
    )
  }

  /**
   * Get unoptimized media assets
   */
  static async getUnoptimized(limit = 20): Promise<MediaAsset[]> {
    return query<MediaAsset>(
      `SELECT * FROM media_assets
       WHERE optimized = false
       ORDER BY created_at ASC
       LIMIT $1`,
      [limit]
    )
  }

  /**
   * Mark media asset as optimized
   */
  static async markAsOptimized(
    id: string,
    cdnUrl?: string
  ): Promise<MediaAsset> {
    const updateFields = ['optimized = true']
    const updateValues: any[] = []
    let paramIndex = 1

    if (cdnUrl) {
      updateFields.push(`cdn_url = $${paramIndex}`)
      updateValues.push(cdnUrl)
      paramIndex++
    }

    updateValues.push(id)

    const result = await queryOne<MediaAsset>(
      `UPDATE media_assets
       SET ${updateFields.join(', ')}
       WHERE id = $${paramIndex}
       RETURNING *`,
      updateValues
    )

    if (!result) {
      throw new Error('Media asset not found')
    }

    return result
  }

  /**
   * Get media statistics for a project
   */
  static async getProjectStats(projectId: string): Promise<{
    total: number
    by_type: Record<string, number>
    total_size: number
    optimized_count: number
  }> {
    const [totalResult, typeResult, sizeResult, optimizedResult] = await Promise.all([
      queryOne<{ count: string }>(
        'SELECT COUNT(*) as count FROM media_assets WHERE project_id = $1',
        [projectId]
      ),
      query<{ file_type: string; count: string }>(
        `SELECT file_type, COUNT(*) as count
         FROM media_assets
         WHERE project_id = $1
         GROUP BY file_type`,
        [projectId]
      ),
      queryOne<{ total_size: string }>(
        'SELECT COALESCE(SUM(file_size), 0) as total_size FROM media_assets WHERE project_id = $1',
        [projectId]
      ),
      queryOne<{ count: string }>(
        'SELECT COUNT(*) as count FROM media_assets WHERE project_id = $1 AND optimized = true',
        [projectId]
      ),
    ])

    return {
      total: parseInt(totalResult?.count || '0'),
      by_type: typeResult?.reduce((acc, row) => {
        acc[row.file_type] = parseInt(row.count)
        return acc
      }, {} as Record<string, number>) || {},
      total_size: parseInt(sizeResult?.total_size || '0'),
      optimized_count: parseInt(optimizedResult?.count || '0'),
    }
  }

  /**
   * Get total media size across all projects
   */
  static async getTotalStorageUsed(): Promise<number> {
    const result = await queryOne<{ total_size: string }>(
      'SELECT COALESCE(SUM(file_size), 0) as total_size FROM media_assets'
    )
    return parseInt(result?.total_size || '0')
  }

  /**
   * Get largest media assets
   */
  static async getLargest(limit = 10): Promise<MediaAsset[]> {
    return query<MediaAsset>(
      `SELECT ma.*, pp.title as project_title
       FROM media_assets ma
       JOIN portfolio_projects pp ON ma.project_id = pp.id
       ORDER BY ma.file_size DESC
       LIMIT $1`,
      [limit]
    )
  }

  /**
   * Get recently uploaded media assets
   */
  static async getRecentlyUploaded(days = 7, limit = 20): Promise<MediaAsset[]> {
    return query<MediaAsset>(
      `SELECT ma.*, pp.title as project_title
       FROM media_assets ma
       JOIN portfolio_projects pp ON ma.project_id = pp.id
       WHERE ma.created_at >= NOW() - INTERVAL '${days} days'
       ORDER BY ma.created_at DESC
       LIMIT $1`,
      [limit]
    )
  }

  /**
   * Search media assets by filename
   */
  static async searchByName(
    searchTerm: string,
    limit = 20
  ): Promise<MediaAsset[]> {
    return query<MediaAsset>(
      `SELECT ma.*, pp.title as project_title
       FROM media_assets ma
       JOIN portfolio_projects pp ON ma.project_id = pp.id
       WHERE ma.file_name ILIKE $1
       ORDER BY ma.created_at DESC
       LIMIT $2`,
      [`%${searchTerm}%`, limit]
    )
  }

  /**
   * Bulk update optimization status
   */
  static async bulkMarkAsOptimized(
    ids: string[],
    cdnUrls: Record<string, string> = {}
  ): Promise<MediaAsset[]> {
    if (ids.length === 0) {
      return []
    }

    return transaction(async (client) => {
      const updatedAssets: MediaAsset[] = []

      for (const id of ids) {
        const cdnUrl = cdnUrls[id]
        const updateFields = ['optimized = true']
        const updateValues: any[] = []
        let paramIndex = 1

        if (cdnUrl) {
          updateFields.push(`cdn_url = $${paramIndex}`)
          updateValues.push(cdnUrl)
          paramIndex++
        }

        updateValues.push(id)

        const result = await client.queryOne<MediaAsset>(
          `UPDATE media_assets
           SET ${updateFields.join(', ')}
           WHERE id = $${paramIndex}
           RETURNING *`,
          updateValues
        )

        if (result) {
          updatedAssets.push(result)
        }
      }

      return updatedAssets
    })
  }

  /**
   * Get orphaned media assets (assets without valid projects)
   */
  static async getOrphaned(): Promise<MediaAsset[]> {
    return query<MediaAsset>(
      `SELECT ma.*
       FROM media_assets ma
       LEFT JOIN portfolio_projects pp ON ma.project_id = pp.id
       WHERE pp.id IS NULL
       ORDER BY ma.created_at DESC`
    )
  }

  /**
   * Delete orphaned media assets
   */
  static async deleteOrphaned(): Promise<number> {
    const result = await query(
      `DELETE FROM media_assets
       WHERE project_id NOT IN (SELECT id FROM portfolio_projects)`
    )
    return result.rowCount || 0
  }
}
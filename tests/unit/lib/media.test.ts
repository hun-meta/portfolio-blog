import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { query, queryOne } from '@/lib/db'
import { MediaAsset } from '@/types'

describe('Media Asset Handling', () => {
  const testProjectId = 'test-project-id'

  beforeEach(async () => {
    // Create a test project for media asset testing
    await query(
      `INSERT INTO portfolio_projects (id, title, overview, category, technologies, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [testProjectId, 'Test Project for Media', 'Test overview', 'web-app', ['React'], true, 1]
    )
  })

  afterEach(async () => {
    // Clean up media assets and test project
    await query('DELETE FROM media_assets WHERE project_id = $1', [testProjectId])
    await query('DELETE FROM portfolio_projects WHERE id = $1', [testProjectId])
  })

  it('should create a new media asset', async () => {
    const mediaData = {
      project_id: testProjectId,
      file_url: 'https://example.com/image.jpg',
      file_type: 'image' as const,
      file_name: 'test-image.jpg',
      file_size: 1024000,
      mime_type: 'image/jpeg',
      s3_key: 'media/test-image.jpg',
      s3_bucket: 'test-bucket',
      s3_region: 'us-east-1',
      width: 1920,
      height: 1080,
      optimized: true,
    }

    const result = await queryOne<MediaAsset>(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, width, height, optimized
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING *`,
      [
        mediaData.project_id,
        mediaData.file_url,
        mediaData.file_type,
        mediaData.file_name,
        mediaData.file_size,
        mediaData.mime_type,
        mediaData.s3_key,
        mediaData.s3_bucket,
        mediaData.s3_region,
        mediaData.width,
        mediaData.height,
        mediaData.optimized,
      ]
    )

    expect(result).toBeDefined()
    expect(result?.project_id).toBe(mediaData.project_id)
    expect(result?.file_url).toBe(mediaData.file_url)
    expect(result?.file_type).toBe(mediaData.file_type)
    expect(result?.file_name).toBe(mediaData.file_name)
    expect(result?.file_size).toBe(mediaData.file_size)
    expect(result?.mime_type).toBe(mediaData.mime_type)
    expect(result?.s3_key).toBe(mediaData.s3_key)
    expect(result?.s3_bucket).toBe(mediaData.s3_bucket)
    expect(result?.s3_region).toBe(mediaData.s3_region)
    expect(result?.width).toBe(mediaData.width)
    expect(result?.height).toBe(mediaData.height)
    expect(result?.optimized).toBe(mediaData.optimized)
    expect(result?.id).toBeDefined()
    expect(result?.created_at).toBeDefined()
  })

  it('should retrieve media assets by project ID', async () => {
    // Create multiple media assets
    const mediaAsset1 = await queryOne<MediaAsset>(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, optimized
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [testProjectId, 'https://example.com/image1.jpg', 'image', 'image1.jpg', 1000000, 'image/jpeg', 'media/image1.jpg', 'test-bucket', 'us-east-1', true]
    )

    const mediaAsset2 = await queryOne<MediaAsset>(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, optimized
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [testProjectId, 'https://example.com/video.mp4', 'video', 'video.mp4', 5000000, 'video/mp4', 'media/video.mp4', 'test-bucket', 'us-east-1', false]
    )

    // Retrieve all media assets for the project
    const mediaAssets = await query<MediaAsset>(
      'SELECT * FROM media_assets WHERE project_id = $1 ORDER BY created_at ASC',
      [testProjectId]
    )

    expect(mediaAssets).toHaveLength(2)
    expect(mediaAssets[0]?.id).toBe(mediaAsset1?.id)
    expect(mediaAssets[1]?.id).toBe(mediaAsset2?.id)
    expect(mediaAssets[0]?.file_type).toBe('image')
    expect(mediaAssets[1]?.file_type).toBe('video')
  })

  it('should handle video assets with duration and thumbnail', async () => {
    const videoData = {
      project_id: testProjectId,
      file_url: 'https://example.com/video.mp4',
      file_type: 'video' as const,
      file_name: 'test-video.mp4',
      file_size: 10000000,
      mime_type: 'video/mp4',
      s3_key: 'media/test-video.mp4',
      s3_bucket: 'test-bucket',
      s3_region: 'us-east-1',
      width: 1920,
      height: 1080,
      duration_seconds: 120,
      thumbnail_url: 'https://example.com/video-thumbnail.jpg',
      optimized: true,
    }

    const result = await queryOne<MediaAsset>(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, width, height, duration_seconds,
        thumbnail_url, optimized
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
       RETURNING *`,
      [
        videoData.project_id,
        videoData.file_url,
        videoData.file_type,
        videoData.file_name,
        videoData.file_size,
        videoData.mime_type,
        videoData.s3_key,
        videoData.s3_bucket,
        videoData.s3_region,
        videoData.width,
        videoData.height,
        videoData.duration_seconds,
        videoData.thumbnail_url,
        videoData.optimized,
      ]
    )

    expect(result).toBeDefined()
    expect(result?.file_type).toBe('video')
    expect(result?.duration_seconds).toBe(videoData.duration_seconds)
    expect(result?.thumbnail_url).toBe(videoData.thumbnail_url)
    expect(result?.width).toBe(videoData.width)
    expect(result?.height).toBe(videoData.height)
  })

  it('should update media asset optimization status', async () => {
    // Create an unoptimized media asset
    const mediaAsset = await queryOne<MediaAsset>(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, optimized
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [testProjectId, 'https://example.com/image.jpg', 'image', 'image.jpg', 2000000, 'image/jpeg', 'media/image.jpg', 'test-bucket', 'us-east-1', false]
    )

    expect(mediaAsset).toBeDefined()
    expect(mediaAsset?.optimized).toBe(false)

    // Update optimization status and add CDN URL
    const updatedAsset = await queryOne<MediaAsset>(
      `UPDATE media_assets
       SET optimized = $1, cdn_url = $2
       WHERE id = $3
       RETURNING *`,
      [true, 'https://cdn.example.com/image.jpg', mediaAsset?.id]
    )

    expect(updatedAsset).toBeDefined()
    expect(updatedAsset?.optimized).toBe(true)
    expect(updatedAsset?.cdn_url).toBe('https://cdn.example.com/image.jpg')
  })

  it('should delete media assets', async () => {
    // Create a media asset
    const mediaAsset = await queryOne<MediaAsset>(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, optimized
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [testProjectId, 'https://example.com/image.jpg', 'image', 'image.jpg', 1500000, 'image/jpeg', 'media/image.jpg', 'test-bucket', 'us-east-1', true]
    )

    expect(mediaAsset).toBeDefined()
    const assetId = mediaAsset?.id

    // Delete the media asset
    await query('DELETE FROM media_assets WHERE id = $1', [assetId])

    // Verify it's deleted
    const deletedAsset = await queryOne<MediaAsset>(
      'SELECT * FROM media_assets WHERE id = $1',
      [assetId]
    )

    expect(deletedAsset).toBeNull()
  })

  it('should enforce file type constraints', async () => {
    try {
      await query(
        `INSERT INTO media_assets (
          project_id, file_url, file_type, file_name, file_size, mime_type,
          s3_key, s3_bucket, s3_region, optimized
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [testProjectId, 'https://example.com/file.txt', 'invalid-type', 'file.txt', 1000, 'text/plain', 'media/file.txt', 'test-bucket', 'us-east-1', true]
      )
      // If we reach here, the test should fail
      expect(true).toBe(false)
    } catch (error: any) {
      expect(error.message).toContain('check constraint')
    }
  })

  it('should handle document assets', async () => {
    const documentData = {
      project_id: testProjectId,
      file_url: 'https://example.com/document.pdf',
      file_type: 'document' as const,
      file_name: 'test-document.pdf',
      file_size: 500000,
      mime_type: 'application/pdf',
      s3_key: 'media/test-document.pdf',
      s3_bucket: 'test-bucket',
      s3_region: 'us-east-1',
      optimized: true,
    }

    const result = await queryOne<MediaAsset>(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, optimized
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        documentData.project_id,
        documentData.file_url,
        documentData.file_type,
        documentData.file_name,
        documentData.file_size,
        documentData.mime_type,
        documentData.s3_key,
        documentData.s3_bucket,
        documentData.s3_region,
        documentData.optimized,
      ]
    )

    expect(result).toBeDefined()
    expect(result?.file_type).toBe('document')
    expect(result?.mime_type).toBe('application/pdf')
    expect(result?.file_size).toBe(documentData.file_size)
  })

  it('should sort media assets by creation date', async () => {
    // Create multiple media assets with different timestamps
    await query(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, optimized, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [testProjectId, 'https://example.com/image1.jpg', 'image', 'image1.jpg', 1000000, 'image/jpeg', 'media/image1.jpg', 'test-bucket', 'us-east-1', true, '2024-01-01 10:00:00']
    )

    await query(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, optimized, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [testProjectId, 'https://example.com/image2.jpg', 'image', 'image2.jpg', 1000000, 'image/jpeg', 'media/image2.jpg', 'test-bucket', 'us-east-1', true, '2024-01-01 12:00:00']
    )

    // Retrieve assets ordered by creation date
    const mediaAssets = await query<MediaAsset>(
      'SELECT * FROM media_assets WHERE project_id = $1 ORDER BY created_at ASC',
      [testProjectId]
    )

    expect(mediaAssets).toHaveLength(2)
    expect(new Date(mediaAssets[0]?.created_at || '')).toBeBefore(new Date(mediaAssets[1]?.created_at || ''))
  })

  it('should filter media assets by file type', async () => {
    // Create different types of media assets
    await query(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, optimized
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [testProjectId, 'https://example.com/image.jpg', 'image', 'image.jpg', 1000000, 'image/jpeg', 'media/image.jpg', 'test-bucket', 'us-east-1', true]
    )

    await query(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, optimized
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [testProjectId, 'https://example.com/video.mp4', 'video', 'video.mp4', 5000000, 'video/mp4', 'media/video.mp4', 'test-bucket', 'us-east-1', true]
    )

    await query(
      `INSERT INTO media_assets (
        project_id, file_url, file_type, file_name, file_size, mime_type,
        s3_key, s3_bucket, s3_region, optimized
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [testProjectId, 'https://example.com/document.pdf', 'document', 'document.pdf', 500000, 'application/pdf', 'media/document.pdf', 'test-bucket', 'us-east-1', true]
    )

    // Filter by file type
    const images = await query<MediaAsset>(
      'SELECT * FROM media_assets WHERE project_id = $1 AND file_type = $2',
      [testProjectId, 'image']
    )

    const videos = await query<MediaAsset>(
      'SELECT * FROM media_assets WHERE project_id = $1 AND file_type = $2',
      [testProjectId, 'video']
    )

    const documents = await query<MediaAsset>(
      'SELECT * FROM media_assets WHERE project_id = $1 AND file_type = $2',
      [testProjectId, 'document']
    )

    expect(images).toHaveLength(1)
    expect(videos).toHaveLength(1)
    expect(documents).toHaveLength(1)
    expect(images[0]?.file_type).toBe('image')
    expect(videos[0]?.file_type).toBe('video')
    expect(documents[0]?.file_type).toBe('document')
  })
})
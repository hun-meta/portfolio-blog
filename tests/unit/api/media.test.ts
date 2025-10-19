import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST, GET, DELETE } from '@/app/api/projects/[id]/media/route'
import { GET as getMediaAsset, DELETE as deleteMediaAsset } from '@/app/api/media/[id]/route'
import { query, queryOne } from '@/lib/db'
import { MediaAsset } from '@/types'

// Mock the database functions
vi.mock('@/lib/db', () => ({
  query: vi.fn(),
  queryOne: vi.fn(),
}))

// Mock authentication
vi.mock('@/lib/auth', () => ({
  getServerSession: vi.fn(() => Promise.resolve({
    user: { email: 'admin@example.com', name: 'Admin User' }
  })),
  isAdmin: vi.fn(() => true),
}))

// Mock storage functions
vi.mock('@/lib/storage', () => ({
  uploadFile: vi.fn(),
  deleteFile: vi.fn(),
  getSignedUrl: vi.fn(),
}))

const mockQuery = vi.mocked(query)
const mockQueryOne = vi.mocked(queryOne)
const { uploadFile, deleteFile, getSignedUrl } = vi.mocked(await import('@/lib/storage'))

describe('/api/projects/[id]/media API Endpoints', () => {
  const testProjectId = 'test-project-id'
  const testMediaAsset: MediaAsset = {
    id: 'media-1',
    project_id: testProjectId,
    file_url: 'https://example-bucket.s3.amazonaws.com/media/test-image.jpg',
    file_type: 'image',
    file_name: 'test-image.jpg',
    file_size: 1024000,
    mime_type: 'image/jpeg',
    s3_key: 'media/test-image.jpg',
    s3_bucket: 'test-bucket',
    s3_region: 'us-east-1',
    width: 1920,
    height: 1080,
    optimized: true,
    cdn_url: 'https://cdn.example.com/media/test-image.jpg',
    created_at: '2024-01-01T00:00:00Z',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('GET /api/projects/[id]/media', () => {
    it('should return all media assets for a project', async () => {
      const mockMediaAssets: MediaAsset[] = [testMediaAsset]

      mockQuery.mockResolvedValue(mockMediaAssets)

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media`)
      const response = await GET(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual(mockMediaAssets)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('SELECT * FROM media_assets WHERE project_id = $1'),
        [testProjectId]
      )
    })

    it('should filter media assets by file type', async () => {
      const mockMediaAssets: MediaAsset[] = [testMediaAsset]

      mockQuery.mockResolvedValue(mockMediaAssets)

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media?type=image`)
      const response = await GET(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(mockQuery).toHaveBeenCalledWith(
        expect.stringContaining('WHERE project_id = $1 AND file_type = $2'),
        [testProjectId, 'image']
      )
    })

    it('should handle empty media assets list', async () => {
      mockQuery.mockResolvedValue([])

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media`)
      const response = await GET(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual([])
    })

    it('should handle database errors', async () => {
      mockQuery.mockRejectedValue(new Error('Database connection failed'))

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media`)
      const response = await GET(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Failed to fetch media assets')
    })
  })

  describe('POST /api/projects/[id]/media', () => {
    const mockFile = new File(['test content'], 'test-image.jpg', { type: 'image/jpeg' })
    const mockFormData = new FormData()
    mockFormData.append('file', mockFile)
    mockFormData.append('file_type', 'image')

    it('should upload a new media asset', async () => {
      const uploadResult = {
        url: 'https://example-bucket.s3.amazonaws.com/media/uploaded-image.jpg',
        key: 'media/uploaded-image.jpg',
        size: 1024000,
        type: 'image/jpeg',
      }

      uploadFile.mockResolvedValue(uploadResult)
      mockQueryOne.mockResolvedValue({
        ...testMediaAsset,
        id: 'new-media-id',
        file_url: uploadResult.url,
        s3_key: uploadResult.key,
        file_size: uploadResult.size,
        mime_type: uploadResult.type,
      })

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media`, {
        method: 'POST',
        body: mockFormData,
      })

      const response = await POST(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data.success).toBe(true)
      expect(data.data).toBeDefined()
      expect(uploadFile).toHaveBeenCalledWith(
        expect.any(File),
        expect.stringContaining('media/'),
        testProjectId
      )
    })

    it('should validate file presence', async () => {
      const emptyFormData = new FormData()
      emptyFormData.append('file_type', 'image')

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media`, {
        method: 'POST',
        body: emptyFormData,
      })

      const response = await POST(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('File is required')
    })

    it('should validate file type', async () => {
      const invalidFormData = new FormData()
      invalidFormData.append('file', mockFile)
      invalidFormData.append('file_type', 'invalid-type')

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media`, {
        method: 'POST',
        body: invalidFormData,
      })

      const response = await POST(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(400)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Invalid file type')
    })

    it('should handle upload errors', async () => {
      uploadFile.mockRejectedValue(new Error('S3 upload failed'))

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media`, {
        method: 'POST',
        body: mockFormData,
      })

      const response = await POST(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Failed to upload file')
    })

    it('should handle database errors during media creation', async () => {
      uploadFile.mockResolvedValue({
        url: 'https://example-bucket.s3.amazonaws.com/media/uploaded-image.jpg',
        key: 'media/uploaded-image.jpg',
        size: 1024000,
        type: 'image/jpeg',
      })

      mockQueryOne.mockRejectedValue(new Error('Database constraint violation'))

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media`, {
        method: 'POST',
        body: mockFormData,
      })

      const response = await POST(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Failed to create media asset')
    })

    it('should extract image dimensions for image files', async () => {
      // Mock image dimension extraction
      const mockImageBuffer = Buffer.from('fake-image-data')
      vi.mock('sharp', () => ({
        default: vi.fn().mockImplementation(() => ({
          metadata: vi.fn().mockResolvedValue({ width: 1920, height: 1080 }),
          resize: vi.fn().mockReturnThis(),
          jpeg: vi.fn().mockReturnThis(),
          toBuffer: vi.fn().mockResolvedValue(mockImageBuffer),
        })),
      }))

      uploadFile.mockResolvedValue({
        url: 'https://example-bucket.s3.amazonaws.com/media/uploaded-image.jpg',
        key: 'media/uploaded-image.jpg',
        size: 1024000,
        type: 'image/jpeg',
      })

      mockQueryOne.mockResolvedValue({
        ...testMediaAsset,
        id: 'new-media-id',
        width: 1920,
        height: 1080,
      })

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media`, {
        method: 'POST',
        body: mockFormData,
      })

      const response = await POST(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(201)
      expect(data.success).toBe(true)
      expect(data.data.width).toBe(1920)
      expect(data.data.height).toBe(1080)
    })
  })

  describe('DELETE /api/projects/[id]/media', () => {
    it('should delete all media assets for a project', async () => {
      const mockMediaAssets: MediaAsset[] = [testMediaAsset]
      mockQuery.mockResolvedValue(mockMediaAssets)
      deleteFile.mockResolvedValue(undefined)

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media`, {
        method: 'DELETE',
      })

      const response = await DELETE(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.message).toBe('All media assets deleted successfully')
      expect(deleteFile).toHaveBeenCalledWith(testMediaAsset.s3_key)
    })

    it('should handle empty media assets list during deletion', async () => {
      mockQuery.mockResolvedValue([])

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media`, {
        method: 'DELETE',
      })

      const response = await DELETE(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.message).toBe('No media assets found to delete')
    })

    it('should handle storage deletion errors', async () => {
      const mockMediaAssets: MediaAsset[] = [testMediaAsset]
      mockQuery.mockResolvedValue(mockMediaAssets)
      deleteFile.mockRejectedValue(new Error('S3 deletion failed'))

      const request = new NextRequest(`http://localhost:3000/api/projects/${testProjectId}/media`, {
        method: 'DELETE',
      })

      const response = await DELETE(request, { params: Promise.resolve({ id: testProjectId }) })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Failed to delete media assets')
    })
  })
})

describe('/api/media/[id] API Endpoints', () => {
  const testMediaId = 'media-1'
  const testMediaAsset: MediaAsset = {
    id: testMediaId,
    project_id: 'test-project-id',
    file_url: 'https://example-bucket.s3.amazonaws.com/media/test-image.jpg',
    file_type: 'image',
    file_name: 'test-image.jpg',
    file_size: 1024000,
    mime_type: 'image/jpeg',
    s3_key: 'media/test-image.jpg',
    s3_bucket: 'test-bucket',
    s3_region: 'us-east-1',
    width: 1920,
    height: 1080,
    optimized: true,
    created_at: '2024-01-01T00:00:00Z',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('GET /api/media/[id]', () => {
    it('should return a specific media asset', async () => {
      mockQueryOne.mockResolvedValue(testMediaAsset)

      const request = new NextRequest(`http://localhost:3000/api/media/${testMediaId}`)
      const response = await getMediaAsset(request, { params: Promise.resolve({ id: testMediaId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data).toEqual(testMediaAsset)
      expect(mockQueryOne).toHaveBeenCalledWith(
        expect.stringContaining('SELECT * FROM media_assets WHERE id = $1'),
        [testMediaId]
      )
    })

    it('should return 404 for non-existent media asset', async () => {
      mockQueryOne.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/media/non-existent')
      const response = await getMediaAsset(request, { params: Promise.resolve({ id: 'non-existent' }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Media asset not found')
    })

    it('should generate signed URL for non-public assets', async () => {
      const nonPublicAsset = { ...testMediaAsset, cdn_url: null }
      const signedUrl = 'https://example-bucket.s3.amazonaws.com/media/test-image.jpg?signature=abc123'

      mockQueryOne.mockResolvedValue(nonPublicAsset)
      getSignedUrl.mockResolvedValue(signedUrl)

      const request = new NextRequest(`http://localhost:3000/api/media/${testMediaId}?signed=true`)
      const response = await getMediaAsset(request, { params: Promise.resolve({ id: testMediaId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.data.signed_url).toBe(signedUrl)
      expect(getSignedUrl).toHaveBeenCalledWith(nonPublicAsset.s3_key)
    })
  })

  describe('DELETE /api/media/[id]', () => {
    it('should delete a specific media asset', async () => {
      mockQueryOne.mockResolvedValue(testMediaAsset)
      deleteFile.mockResolvedValue(undefined)

      const request = new NextRequest(`http://localhost:3000/api/media/${testMediaId}`, {
        method: 'DELETE',
      })

      const response = await deleteMediaAsset(request, { params: Promise.resolve({ id: testMediaId }) })
      const data = await response.json()

      expect(response.status).toBe(200)
      expect(data.success).toBe(true)
      expect(data.message).toBe('Media asset deleted successfully')
      expect(deleteFile).toHaveBeenCalledWith(testMediaAsset.s3_key)
    })

    it('should return 404 when deleting non-existent media asset', async () => {
      mockQueryOne.mockResolvedValue(null)

      const request = new NextRequest('http://localhost:3000/api/media/non-existent', {
        method: 'DELETE',
      })

      const response = await deleteMediaAsset(request, { params: Promise.resolve({ id: 'non-existent' }) })
      const data = await response.json()

      expect(response.status).toBe(404)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Media asset not found')
    })

    it('should handle storage deletion errors', async () => {
      mockQueryOne.mockResolvedValue(testMediaAsset)
      deleteFile.mockRejectedValue(new Error('S3 deletion failed'))

      const request = new NextRequest(`http://localhost:3000/api/media/${testMediaId}`, {
        method: 'DELETE',
      })

      const response = await deleteMediaAsset(request, { params: Promise.resolve({ id: testMediaId }) })
      const data = await response.json()

      expect(response.status).toBe(500)
      expect(data.success).toBe(false)
      expect(data.error?.message).toBe('Failed to delete media asset')
    })
  })
})
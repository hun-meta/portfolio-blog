import { PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { s3Client, getBucketInfo } from '@/lib/storage'
import { MediaModel, CreateMediaAssetData } from '@/lib/models/media'
import { sanitizeFilename } from '@/lib/config'
import sharp from 'sharp'
import { v4 as uuidv4 } from 'uuid'

export interface UploadOptions {
  folder?: string
  projectId?: string
  optimizeImages?: boolean
  generateThumbnails?: boolean
}

export interface UploadResult {
  url: string
  key: string
  size: number
  type: string
  width?: number
  height?: number
  thumbnailUrl?: string
  optimized?: boolean
}

export class UploadService {
  /**
   * Upload a file to S3
   */
  static async uploadFile(
    file: File,
    options: UploadOptions = {}
  ): Promise<UploadResult> {
    const bucketInfo = getBucketInfo()
    if (!bucketInfo.configured) {
      throw new Error('Storage not configured')
    }

    const {
      folder = 'media',
      projectId = 'default',
      optimizeImages = true,
      generateThumbnails = true,
    } = options

    // Generate unique filename
    const fileExtension = file.name.split('.').pop() || ''
    const sanitizedName = sanitizeFilename(file.name.replace(`.${fileExtension}`, ''))
    const uniqueFilename = `${sanitizedName}-${uuidv4()}.${fileExtension}`
    const key = `${folder}/${projectId}/${uniqueFilename}`

    // Prepare upload parameters
    const uploadParams = {
      Bucket: bucketInfo.bucket,
      Key: key,
      Body: file.stream() as any,
      ContentType: file.type,
      ContentLength: file.size,
    }

    // Upload to S3
    try {
      await s3Client.send(new PutObjectCommand(uploadParams))
    } catch (error) {
      console.error('Failed to upload file to S3:', error)
      throw new Error('Failed to upload file')
    }

    // Process the file if it's an image
    let processedResult: Partial<UploadResult> = {}
    if (file.type.startsWith('image/') && (optimizeImages || generateThumbnails)) {
      processedResult = await this.processImage(file, key, {
        optimize: optimizeImages,
        generateThumbnail: generateThumbnails,
        projectId,
      })
    }

    // Get video duration if it's a video file
    let durationSeconds: number | undefined
    if (file.type.startsWith('video/')) {
      durationSeconds = await this.getVideoDuration(file)
    }

    return {
      url: `https://${bucketInfo.bucket}.s3.${bucketInfo.region}.amazonaws.com/${key}`,
      key,
      size: file.size,
      type: file.type,
      width: processedResult.width,
      height: processedResult.height,
      thumbnailUrl: processedResult.thumbnailUrl,
      optimized: processedResult.optimized || optimizeImages,
      duration_seconds: durationSeconds,
    }
  }

  /**
   * Create a media asset record in the database
   */
  static async createMediaAsset(
    projectId: string,
    uploadResult: UploadResult,
    fileType: 'image' | 'video' | 'document'
  ): Promise<any> {
    const bucketInfo = getBucketInfo()

    const mediaData: CreateMediaAssetData = {
      project_id: projectId,
      file_url: uploadResult.url,
      file_type: fileType,
      file_name: uploadResult.key.split('/').pop() || '',
      file_size: uploadResult.size,
      mime_type: uploadResult.type,
      s3_key: uploadResult.key,
      s3_bucket: bucketInfo.bucket,
      s3_region: bucketInfo.region,
      width: uploadResult.width,
      height: uploadResult.height,
      duration_seconds: uploadResult.duration_seconds,
      thumbnail_url: uploadResult.thumbnailUrl,
      optimized: uploadResult.optimized || false,
    }

    return MediaModel.create(mediaData)
  }

  /**
   * Process image: optimize and generate thumbnail
   */
  private static async processImage(
    file: File,
    originalKey: string,
    options: {
      optimize: boolean
      generateThumbnail: boolean
      projectId: string
    }
  ): Promise<Partial<UploadResult>> {
    const result: Partial<UploadResult> = {}

    try {
      const imageBuffer = Buffer.from(await file.arrayBuffer())
      const metadata = await sharp(imageBuffer).metadata()

      result.width = metadata.width
      result.height = metadata.height

      const bucketInfo = getBucketInfo()
      const keyParts = originalKey.split('/')
      const baseKey = keyParts.slice(0, -1).join('/')
      const filename = keyParts[keyParts.length - 1]
      const nameWithoutExt = filename.replace(/\.[^/.]+$/, '')

      // Optimize main image
      if (options.optimize) {
        let optimizedImage = sharp(imageBuffer)

        // Resize if too large (max 2048px width/height)
        if (metadata.width && metadata.width > 2048) {
          optimizedImage = optimizedImage.resize(2048, null, {
            withoutEnlargement: true,
          })
        } else if (metadata.height && metadata.height > 2048) {
          optimizedImage = optimizedImage.resize(null, 2048, {
            withoutEnlargement: true,
          })
        }

        // Convert to appropriate format and quality
        let optimizedBuffer: Buffer
        if (file.type === 'image/png' && metadata.hasAlpha) {
          optimizedBuffer = await optimizedImage
            .png({ quality: 90, compressionLevel: 9 })
            .toBuffer()
        } else {
          optimizedBuffer = await optimizedImage
            .jpeg({ quality: 85, progressive: true })
            .toBuffer()
        }

        const optimizedKey = `${baseKey}/${nameWithoutExt}-optimized.jpg`
        await this.uploadBuffer(optimizedBuffer, optimizedKey, 'image/jpeg')

        result.optimized = true
      }

      // Generate thumbnail
      if (options.generateThumbnail) {
        const thumbnailBuffer = await sharp(imageBuffer)
          .resize(400, 300, {
            fit: 'cover',
            position: 'center',
          })
          .jpeg({ quality: 80 })
          .toBuffer()

        const thumbnailKey = `${baseKey}/${nameWithoutExt}-thumbnail.jpg`
        await this.uploadBuffer(thumbnailBuffer, thumbnailKey, 'image/jpeg')

        result.thumbnailUrl = `https://${bucketInfo.bucket}.s3.${bucketInfo.region}.amazonaws.com/${thumbnailKey}`
      }
    } catch (error) {
      console.error('Failed to process image:', error)
      // Don't throw here, just log the error and continue
    }

    return result
  }

  /**
   * Upload buffer to S3
   */
  private static async uploadBuffer(
    buffer: Buffer,
    key: string,
    contentType: string
  ): Promise<void> {
    const bucketInfo = getBucketInfo()

    const uploadParams = {
      Bucket: bucketInfo.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
    }

    await s3Client.send(new PutObjectCommand(uploadParams))
  }

  /**
   * Get video duration (simplified implementation)
   */
  private static async getVideoDuration(file: File): Promise<number | undefined> {
    // This is a simplified implementation
    // In a real application, you would use a library like ffmpeg
    // For now, we'll return undefined
    return undefined
  }

  /**
   * Generate a presigned URL for file upload
   */
  static async generateUploadUrl(
    key: string,
    contentType: string,
    expiresIn = 3600
  ): Promise<string> {
    const bucketInfo = getBucketInfo()
    if (!bucketInfo.configured) {
      throw new Error('Storage not configured')
    }

    const command = new PutObjectCommand({
      Bucket: bucketInfo.bucket,
      Key: key,
      ContentType: contentType,
    })

    return getSignedUrl(s3Client, command, { expiresIn })
  }

  /**
   * Generate a presigned URL for file download
   */
  static async generateDownloadUrl(
    key: string,
    expiresIn = 3600
  ): Promise<string> {
    const bucketInfo = getBucketInfo()
    if (!bucketInfo.configured) {
      throw new Error('Storage not configured')
    }

    const command = new GetObjectCommand({
      Bucket: bucketInfo.bucket,
      Key: key,
    })

    return getSignedUrl(s3Client, command, { expiresIn })
  }

  /**
   * Delete a file from S3
   */
  static async deleteFile(key: string): Promise<void> {
    const bucketInfo = getBucketInfo()
    if (!bucketInfo.configured) {
      throw new Error('Storage not configured')
    }

    const deleteParams = {
      Bucket: bucketInfo.bucket,
      Key: key,
    }

    try {
      await s3Client.send(new DeleteObjectCommand(deleteParams))
    } catch (error) {
      console.error('Failed to delete file from S3:', error)
      throw new Error('Failed to delete file')
    }

    // Also delete associated optimized and thumbnail files
    const keyParts = key.split('/')
    const baseKey = keyParts.slice(0, -1).join('/')
    const filename = keyParts[keyParts.length - 1]
    const nameWithoutExt = filename.replace(/\.[^/.]+$/, '')

    const optimizedKey = `${baseKey}/${nameWithoutExt}-optimized.jpg`
    const thumbnailKey = `${baseKey}/${nameWithoutExt}-thumbnail.jpg`

    // Try to delete optimized version
    try {
      await s3Client.send(new DeleteObjectCommand({
        Bucket: bucketInfo.bucket,
        Key: optimizedKey,
      }))
    } catch (error) {
      // Ignore if optimized version doesn't exist
    }

    // Try to delete thumbnail
    try {
      await s3Client.send(new DeleteObjectCommand({
        Bucket: bucketInfo.bucket,
        Key: thumbnailKey,
      }))
    } catch (error) {
      // Ignore if thumbnail doesn't exist
    }
  }

  /**
   * Validate file type and size
   */
  static validateFile(file: File, maxSizeMB = 100): { valid: boolean; error?: string } {
    const maxSizeBytes = maxSizeMB * 1024 * 1024

    if (file.size > maxSizeBytes) {
      return {
        valid: false,
        error: `File size exceeds ${maxSizeMB}MB limit`,
      }
    }

    // Check file type
    const allowedTypes = [
      // Images
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/webp',
      'image/svg+xml',
      // Videos
      'video/mp4',
      'video/webm',
      'video/quicktime',
      // Documents
      'application/pdf',
      'text/plain',
      'text/markdown',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ]

    if (!allowedTypes.includes(file.type)) {
      return {
        valid: false,
        error: 'File type not allowed',
      }
    }

    return { valid: true }
  }

  /**
   * Get file type from MIME type
   */
  static getFileType(mimeType: string): 'image' | 'video' | 'document' {
    if (mimeType.startsWith('image/')) {
      return 'image'
    } else if (mimeType.startsWith('video/')) {
      return 'video'
    } else {
      return 'document'
    }
  }

  /**
   * Bulk upload files
   */
  static async uploadMultipleFiles(
    files: File[],
    options: UploadOptions = {}
  ): Promise<UploadResult[]> {
    const results: UploadResult[] = []
    const errors: string[] = []

    for (const file of files) {
      try {
        const validation = this.validateFile(file)
        if (!validation.valid) {
          errors.push(`${file.name}: ${validation.error}`)
          continue
        }

        const result = await this.uploadFile(file, options)
        results.push(result)
      } catch (error) {
        console.error(`Failed to upload ${file.name}:`, error)
        errors.push(`${file.name}: Upload failed`)
      }
    }

    if (errors.length > 0) {
      console.warn('Some files failed to upload:', errors)
    }

    return results
  }
}
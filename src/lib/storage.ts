import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

// Environment-specific S3 configuration
const s3Config = {
  development: {
    // For development, use MinIO or local S3-compatible storage
    endpoint: process.env.MINIO_ENDPOINT || 'http://localhost:9000',
    region: 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || 'minioadmin',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || 'minioadmin',
    },
    forcePathStyle: true, // Required for MinIO
  },
  production: {
    region: process.env.AWS_REGION || 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  },
}

const isDevelopment = process.env.NODE_ENV === 'development'
const currentConfig = isDevelopment ? s3Config.development : s3Config.production

// Create S3 client
const s3Client = new S3Client(currentConfig)

const bucketName = process.env.AWS_S3_BUCKET || 'portfolio-blog-media'

// File upload function
export async function uploadFile(
  file: Buffer,
  key: string,
  contentType: string,
  metadata?: Record<string, string>
): Promise<{ url: string; key: string }> {
  try {
    const command = new PutObjectCommand({
      Bucket: bucketName,
      Key: key,
      Body: file,
      ContentType: contentType,
      Metadata: metadata || {},
    })

    await s3Client.send(command)

    // Generate signed URL for the uploaded file
    const url = await getFileUrl(key)

    return { url, key }
  } catch (error) {
    console.error('❌ S3 upload error:', error)
    throw new Error('Failed to upload file to S3')
  }
}

// Get signed URL for file
export async function getFileUrl(key: string, expiresIn = 3600): Promise<string> {
  try {
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    })

    const url = await getSignedUrl(s3Client, command, { expiresIn })
    return url
  } catch (error) {
    console.error('❌ S3 get URL error:', error)
    throw new Error('Failed to generate file URL')
  }
}

// Delete file
export async function deleteFile(key: string): Promise<void> {
  try {
    const command = new DeleteObjectCommand({
      Bucket: bucketName,
      Key: key,
    })

    await s3Client.send(command)
  } catch (error) {
    console.error('❌ S3 delete error:', error)
    throw new Error('Failed to delete file from S3')
  }
}

// Check if file exists
export async function fileExists(key: string): Promise<boolean> {
  try {
    const command = new GetObjectCommand({
      Bucket: bucketName,
      Key: key,
    })

    await s3Client.send(command)
    return true
  } catch (error: any) {
    if (error.name === 'NoSuchKey') {
      return false
    }
    throw error
  }
}

// Generate unique file key
export function generateFileKey(
  type: 'images' | 'videos' | 'documents',
  filename: string,
  projectId?: string
): string {
  const timestamp = Date.now()
  const randomString = Math.random().toString(36).substring(2, 8)
  const extension = filename.split('.').pop()
  const baseName = filename.split('.').slice(0, -1).join('.')

  if (projectId) {
    return `${type}/${projectId}/${timestamp}-${randomString}-${baseName}.${extension}`
  }

  return `${type}/${timestamp}-${randomString}-${baseName}.${extension}`
}

// Validate file type
export function validateFileType(
  mimeType: string,
  allowedTypes: string[]
): boolean {
  return allowedTypes.includes(mimeType)
}

// Get file MIME type from buffer
export function getMimeType(buffer: Buffer, filename: string): string {
  // Simple MIME type detection based on file extension
  const extension = filename.split('.').pop()?.toLowerCase()

  const mimeTypes: Record<string, string> = {
    // Images
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    svg: 'image/svg+xml',

    // Videos
    mp4: 'video/mp4',
    webm: 'video/webm',
    mov: 'video/quicktime',
    avi: 'video/x-msvideo',

    // Documents
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain',
    md: 'text/markdown',
  }

  return mimeTypes[extension || ''] || 'application/octet-stream'
}

// File size validation
export function validateFileSize(
  size: number,
  maxSize: number = 100 * 1024 * 1024 // 100MB default
): boolean {
  return size <= maxSize
}

// Get S3 bucket info
export async function getBucketInfo(): Promise<{
  bucketName: string
  region: string
  isProduction: boolean
}> {
  return {
    bucketName,
    region: currentConfig.region,
    isProduction: !isDevelopment,
  }
}

// Export s3Client and getSignedUrl for other modules
export { s3Client, getSignedUrl }

export default s3Client
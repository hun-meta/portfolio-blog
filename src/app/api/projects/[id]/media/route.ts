import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { isAdmin } from '@/lib/auth'
import { ProjectModel } from '@/lib/models/project'
import { MediaModel } from '@/lib/models/media'
import { UploadService } from '@/lib/services/upload'
import { deleteFile } from '@/lib/storage'
import { APIResponse } from '@/types'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<APIResponse>> {
  try {
    const { id: projectId } = await params
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type') as 'image' | 'video' | 'document' | null
    const limit = searchParams.get('limit')
    const offset = searchParams.get('offset')

    // Validate project exists
    const project = await ProjectModel.findById(projectId)
    if (!project) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Project not found',
            code: 'NOT_FOUND',
          },
        },
        { status: 404 }
      )
    }

    const filters: any = {}

    if (type) {
      if (!['image', 'video', 'document'].includes(type)) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Invalid file type. Must be one of: image, video, document',
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }
      filters.file_type = type
    }

    if (limit) {
      filters.limit = parseInt(limit)
    }

    if (offset) {
      filters.offset = parseInt(offset)
    }

    const mediaAssets = await MediaModel.findByProject(projectId, filters)

    return NextResponse.json({
      success: true,
      data: mediaAssets,
    })
  } catch (error) {
    console.error('Failed to fetch media assets:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to fetch media assets',
          code: 'FETCH_MEDIA_ERROR',
        },
      },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<APIResponse>> {
  try {
    const session = await getServerSession()
    if (!session?.user?.email || !isAdmin(session.user.email)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Unauthorized',
            code: 'UNAUTHORIZED',
          },
        },
        { status: 401 }
      )
    }

    const { id: projectId } = await params

    // Validate project exists
    const project = await ProjectModel.findById(projectId)
    if (!project) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Project not found',
            code: 'NOT_FOUND',
          },
        },
        { status: 404 }
      )
    }

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const fileType = formData.get('file_type') as string

    if (!file) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'File is required',
            code: 'VALIDATION_ERROR',
          },
        },
        { status: 400 }
      )
    }

    // Validate file type
    const validFileTypes = ['image', 'video', 'document']
    if (!fileType || !validFileTypes.includes(fileType)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Invalid file type. Must be one of: ' + validFileTypes.join(', '),
            code: 'VALIDATION_ERROR',
          },
        },
        { status: 400 }
      )
    }

    // Validate file
    const validation = UploadService.validateFile(file)
    if (!validation.valid) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: validation.error || 'File validation failed',
            code: 'VALIDATION_ERROR',
          },
        },
        { status: 400 }
      )
    }

    // Verify file type matches MIME type
    const detectedFileType = UploadService.getFileType(file.type)
    if (detectedFileType !== fileType) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: `File type mismatch. Expected ${fileType}, but file is ${detectedFileType}`,
            code: 'VALIDATION_ERROR',
          },
        },
        { status: 400 }
      )
    }

    // Upload file
    const uploadResult = await UploadService.uploadFile(file, {
      projectId,
      optimizeImages: true,
      generateThumbnails: true,
    })

    // Create media asset record
    const mediaAsset = await UploadService.createMediaAsset(
      projectId,
      uploadResult,
      fileType as 'image' | 'video' | 'document'
    )

    return NextResponse.json(
      {
        success: true,
        data: mediaAsset,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Failed to upload file:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to upload file',
          code: 'UPLOAD_ERROR',
        },
      },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<APIResponse>> {
  try {
    const session = await getServerSession()
    if (!session?.user?.email || !isAdmin(session.user.email)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Unauthorized',
            code: 'UNAUTHORIZED',
          },
        },
        { status: 401 }
      )
    }

    const { id: projectId } = await params

    // Validate project exists
    const project = await ProjectModel.findById(projectId)
    if (!project) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Project not found',
            code: 'NOT_FOUND',
          },
        },
        { status: 404 }
      )
    }

    // Get all media assets for the project
    const mediaAssets = await MediaModel.findByProject(projectId)

    if (mediaAssets.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No media assets found to delete',
      })
    }

    // Delete files from storage
    const deletePromises = mediaAssets.map(async (asset) => {
      try {
        await deleteFile(asset.s3_key)
      } catch (error) {
        console.error(`Failed to delete file ${asset.s3_key}:`, error)
        // Continue with other files even if one fails
      }
    })

    await Promise.allSettled(deletePromises)

    // Delete media asset records from database
    const deletedCount = await MediaModel.deleteByProject(projectId)

    return NextResponse.json({
      success: true,
      message: 'All media assets deleted successfully',
      data: {
        deletedCount,
      },
    })
  } catch (error) {
    console.error('Failed to delete media assets:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to delete media assets',
          code: 'DELETE_MEDIA_ERROR',
        },
      },
      { status: 500 }
    )
  }
}
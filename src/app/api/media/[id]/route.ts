import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { isAdmin } from '@/lib/auth'
import { MediaModel } from '@/lib/models/media'
import { deleteFile, getSignedUrl } from '@/lib/storage'
import { APIResponse } from '@/types'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<APIResponse>> {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const signed = searchParams.get('signed') === 'true'

    const mediaAsset = await MediaModel.findById(id)

    if (!mediaAsset) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Media asset not found',
            code: 'NOT_FOUND',
          },
        },
        { status: 404 }
      )
    }

    const responseData = { ...mediaAsset }

    // Generate signed URL if requested and asset doesn't have CDN URL
    if (signed && !mediaAsset.cdn_url) {
      try {
        const signedUrl = await getSignedUrl(mediaAsset.s3_key)
        responseData.signed_url = signedUrl
      } catch (error) {
        console.error('Failed to generate signed URL:', error)
        // Continue without signed URL
      }
    }

    return NextResponse.json({
      success: true,
      data: responseData,
    })
  } catch (error) {
    console.error('Failed to fetch media asset:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to fetch media asset',
          code: 'FETCH_MEDIA_ERROR',
        },
      },
      { status: 500 }
    )
  }
}

export async function PUT(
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

    const { id } = await params

    // Check if media asset exists
    const existingAsset = await MediaModel.findById(id)
    if (!existingAsset) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Media asset not found',
            code: 'NOT_FOUND',
          },
        },
        { status: 404 }
      )
    }

    const body = await request.json()

    // Validate update data
    const updateData: any = {}

    if (body.width !== undefined) {
      if (typeof body.width !== 'number' || body.width < 0) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Width must be a positive number',
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }
      updateData.width = body.width
    }

    if (body.height !== undefined) {
      if (typeof body.height !== 'number' || body.height < 0) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Height must be a positive number',
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }
      updateData.height = body.height
    }

    if (body.duration_seconds !== undefined) {
      if (typeof body.duration_seconds !== 'number' || body.duration_seconds < 0) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Duration must be a positive number',
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }
      updateData.duration_seconds = body.duration_seconds
    }

    if (body.thumbnail_url !== undefined) {
      if (body.thumbnail_url && typeof body.thumbnail_url !== 'string') {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Thumbnail URL must be a string',
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }
      updateData.thumbnail_url = body.thumbnail_url
    }

    if (body.optimized !== undefined) {
      if (typeof body.optimized !== 'boolean') {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Optimized must be a boolean',
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }
      updateData.optimized = body.optimized
    }

    if (body.cdn_url !== undefined) {
      if (body.cdn_url && typeof body.cdn_url !== 'string') {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'CDN URL must be a string',
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }
      updateData.cdn_url = body.cdn_url
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'No valid fields to update',
            code: 'VALIDATION_ERROR',
          },
        },
        { status: 400 }
      )
    }

    const updatedAsset = await MediaModel.update(id, updateData)

    return NextResponse.json({
      success: true,
      data: updatedAsset,
    })
  } catch (error) {
    console.error('Failed to update media asset:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to update media asset',
          code: 'UPDATE_MEDIA_ERROR',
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

    const { id } = await params

    // Check if media asset exists
    const existingAsset = await MediaModel.findById(id)
    if (!existingAsset) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Media asset not found',
            code: 'NOT_FOUND',
          },
        },
        { status: 404 }
      )
    }

    // Delete file from storage
    try {
      await deleteFile(existingAsset.s3_key)
    } catch (error) {
      console.error('Failed to delete file from storage:', error)
      // Continue with database deletion even if storage deletion fails
    }

    // Delete media asset record from database
    await MediaModel.delete(id)

    return NextResponse.json({
      success: true,
      message: 'Media asset deleted successfully',
    })
  } catch (error) {
    console.error('Failed to delete media asset:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to delete media asset',
          code: 'DELETE_MEDIA_ERROR',
        },
      },
      { status: 500 }
    )
  }
}
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { CommentService } from '@/lib/services/comment'

export async function GET(request: NextRequest) {
  try {
    // Verify user is authenticated and is admin
    const session = await getServerSession(authOptions)
    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: { message: 'Unauthorized' } },
        { status: 401 }
      )
    }

    // Check if user is admin
    const isAdminUser = process.env.ADMIN_EMAILS?.split(',').includes(session.user.email)
    if (!isAdminUser) {
      return NextResponse.json(
        { success: false, error: { message: 'Admin access required' } },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get('project_id')
    const status = searchParams.get('status') as any
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')
    const search = searchParams.get('search')

    let comments

    if (search) {
      // Search comments
      comments = await CommentService.searchComments(search, projectId, status, limit)
    } else {
      // Get all comments with filters
      comments = await CommentService.getAllComments(projectId, status, limit, offset)
    }

    // Get analytics
    const analytics = await CommentService.getCommentAnalytics()

    return NextResponse.json({
      success: true,
      data: {
        comments,
        analytics,
        pagination: {
          limit,
          offset,
          hasMore: comments.length === limit
        }
      }
    })
  } catch (error) {
    console.error('Admin comments retrieval error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to retrieve comments',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Verify user is authenticated and is admin
    const session = await getServerSession(authOptions)
    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: { message: 'Unauthorized' } },
        { status: 401 }
      )
    }

    // Check if user is admin
    const isAdminUser = process.env.ADMIN_EMAILS?.split(',').includes(session.user.email)
    if (!isAdminUser) {
      return NextResponse.json(
        { success: false, error: { message: 'Admin access required' } },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { commentIds } = body

    if (!commentIds || !Array.isArray(commentIds) || commentIds.length === 0) {
      return NextResponse.json(
        { success: false, error: { message: 'Comment IDs are required' } },
        { status: 400 }
      )
    }

    // Bulk delete comments
    await CommentService.bulkDelete(commentIds)

    return NextResponse.json({
      success: true,
      data: {
        message: `Deleted ${commentIds.length} comment${commentIds.length !== 1 ? 's' : ''}`
      }
    })
  } catch (error) {
    console.error('Admin comments deletion error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to delete comments',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      },
      { status: 500 }
    )
  }
}
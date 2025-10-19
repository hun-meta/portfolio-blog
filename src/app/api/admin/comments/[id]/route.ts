import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { CommentService } from '@/lib/services/comment'

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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
    const { action } = body

    if (!action || !['approve', 'reject', 'flag'].includes(action)) {
      return NextResponse.json(
        { success: false, error: { message: 'Valid action is required (approve, reject, flag)' } },
        { status: 400 }
      )
    }

    const commentId = params.id

    let comment
    switch (action) {
      case 'approve':
        comment = await CommentService.approveComment(commentId)
        break
      case 'reject':
        comment = await CommentService.rejectComment(commentId)
        break
      case 'flag':
        comment = await CommentService.flagComment(commentId)
        break
      default:
        throw new Error('Invalid action')
    }

    return NextResponse.json({
      success: true,
      data: {
        comment,
        message: `Comment ${action}d successfully`
      }
    })
  } catch (error) {
    console.error('Comment moderation error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to moderate comment',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const commentId = params.id

    await CommentService.deleteComment(commentId)

    return NextResponse.json({
      success: true,
      data: {
        message: 'Comment deleted successfully'
      }
    })
  } catch (error) {
    console.error('Comment deletion error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to delete comment',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      },
      { status: 500 }
    )
  }
}
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { CommentService } from '@/lib/services/comment'
import { ProjectModel } from '@/lib/models/project'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { project_id, author_name, author_email, content, parent_id } = body

    // Validate required fields
    if (!project_id || !author_name || !author_email || !content) {
      return NextResponse.json(
        { success: false, error: { message: 'Missing required fields' } },
        { status: 400 }
      )
    }

    // Validate project exists and is published
    const project = await ProjectModel.findById(project_id)
    if (!project || !project.is_published) {
      return NextResponse.json(
        { success: false, error: { message: 'Project not found or not published' } },
        { status: 404 }
      )
    }

    // Create comment (will be pending moderation)
    const comment = await CommentService.createComment({
      project_id,
      author_name,
      author_email,
      content,
      parent_id: parent_id || null
    })

    return NextResponse.json({
      success: true,
      data: {
        comment,
        message: comment.status === 'approved'
          ? 'Comment posted successfully'
          : 'Comment submitted for moderation'
      }
    })
  } catch (error) {
    console.error('Comment creation error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to create comment',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get('project_id')
    const status = searchParams.get('status') as any
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    if (!projectId) {
      return NextResponse.json(
        { success: false, error: { message: 'Project ID is required' } },
        { status: 400 }
      )
    }

    // Validate project exists and is published
    const project = await ProjectModel.findById(projectId)
    if (!project || !project.is_published) {
      return NextResponse.json(
        { success: false, error: { message: 'Project not found or not published' } },
        { status: 404 }
      )
    }

    // Get comments (only approved for public view)
    const comments = await CommentService.getCommentsForProject(projectId, limit, offset)

    // Get comment stats
    const stats = await CommentService.getCommentStats(projectId)

    return NextResponse.json({
      success: true,
      data: {
        comments,
        stats,
        pagination: {
          limit,
          offset,
          hasMore: comments.length === limit
        }
      }
    })
  } catch (error) {
    console.error('Comments retrieval error:', error)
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
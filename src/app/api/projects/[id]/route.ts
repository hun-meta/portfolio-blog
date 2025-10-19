import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { isAdmin } from '@/lib/auth'
import { ProjectModel } from '@/lib/models/project'
import { APIResponse } from '@/types'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<APIResponse>> {
  try {
    const { id } = await params

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Invalid project ID format',
            code: 'VALIDATION_ERROR',
          },
        },
        { status: 400 }
      )
    }

    const project = await ProjectModel.findById(id)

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

    return NextResponse.json({
      success: true,
      data: project,
    })
  } catch (error) {
    console.error('Failed to fetch project:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to fetch project',
          code: 'FETCH_PROJECT_ERROR',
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

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Invalid project ID format',
            code: 'VALIDATION_ERROR',
          },
        },
        { status: 400 }
      )
    }

    // Check if project exists
    const existingProject = await ProjectModel.findById(id)
    if (!existingProject) {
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

    const body = await request.json()

    // Validate data if provided
    if (body.title !== undefined) {
      if (!body.title || !body.title.trim()) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Title is required',
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }
    }

    if (body.overview !== undefined) {
      if (!body.overview || !body.overview.trim()) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Overview is required',
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }
    }

    if (body.category !== undefined) {
      const validCategories = ['web-app', 'mobile-app', 'api', 'tool', 'other']
      if (!validCategories.includes(body.category)) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Invalid category. Must be one of: ' + validCategories.join(', '),
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }
    }

    if (body.technologies !== undefined) {
      if (!Array.isArray(body.technologies)) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Technologies must be an array',
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }
    }

    // Prepare update data
    const updateData: any = {}

    if (body.title !== undefined) {
      updateData.title = body.title.trim()
    }

    if (body.overview !== undefined) {
      updateData.overview = body.overview.trim()
    }

    if (body.category !== undefined) {
      updateData.category = body.category
    }

    if (body.technologies !== undefined) {
      updateData.technologies = body.technologies.filter((tech: string) => tech && tech.trim())
    }

    if (body.links !== undefined) {
      updateData.links = body.links
    }

    if (body.video_embeds !== undefined) {
      updateData.video_embeds = body.video_embeds
    }

    if (body.is_published !== undefined) {
      updateData.is_published = body.is_published
    }

    if (body.sort_order !== undefined) {
      updateData.sort_order = body.sort_order
    }

    const updatedProject = await ProjectModel.update(id, updateData)

    return NextResponse.json({
      success: true,
      data: updatedProject,
    })
  } catch (error) {
    console.error('Failed to update project:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to update project',
          code: 'UPDATE_PROJECT_ERROR',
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

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    if (!uuidRegex.test(id)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Invalid project ID format',
            code: 'VALIDATION_ERROR',
          },
        },
        { status: 400 }
      )
    }

    // Check if project exists
    const existingProject = await ProjectModel.findById(id)
    if (!existingProject) {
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

    await ProjectModel.delete(id)

    return NextResponse.json({
      success: true,
      message: 'Project deleted successfully',
    })
  } catch (error) {
    console.error('Failed to delete project:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to delete project',
          code: 'DELETE_PROJECT_ERROR',
        },
      },
      { status: 500 }
    )
  }
}
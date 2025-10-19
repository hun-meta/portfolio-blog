import { NextRequest, NextResponse } from 'next/server'
import { ProjectModel } from '@/lib/models/project'
import { APIResponse } from '@/types'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<NextResponse<APIResponse>> {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const limit = searchParams.get('limit')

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

    // Verify the original project exists and is published
    const originalProject = await ProjectModel.findById(id)
    if (!originalProject || !originalProject.is_published) {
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

    // Get related projects (by category and technologies)
    const relatedLimit = limit ? Math.min(parseInt(limit), 20) : 6 // Default 6, max 20
    const relatedProjects = await ProjectModel.findRelated(id, relatedLimit)

    return NextResponse.json({
      success: true,
      data: relatedProjects,
      meta: {
        projectId: id,
        count: relatedProjects.length,
        limit: relatedLimit,
      },
    })
  } catch (error) {
    console.error('Failed to fetch related projects:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to fetch related projects',
          code: 'FETCH_RELATED_ERROR',
        },
      },
      { status: 500 }
    )
  }
}
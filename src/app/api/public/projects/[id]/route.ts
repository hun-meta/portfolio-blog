import { NextRequest, NextResponse } from 'next/server'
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

    // Only return published projects for public API
    if (!project || !project.is_published) {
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
    console.error('Failed to fetch public project:', error)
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
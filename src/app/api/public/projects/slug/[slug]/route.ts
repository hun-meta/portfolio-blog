import { NextRequest, NextResponse } from 'next/server'
import { ProjectModel } from '@/lib/models/project'
import { APIResponse } from '@/types'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
): Promise<NextResponse<APIResponse>> {
  try {
    const { slug } = await params

    // Convert slug back to title (replace hyphens with spaces and capitalize)
    const title = slug
      .replace(/-/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase())

    const project = await ProjectModel.findBySlug(slug)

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
    console.error('Failed to fetch project by slug:', error)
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
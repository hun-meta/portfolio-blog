import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { isAdmin } from '@/lib/auth'
import { ProjectModel } from '@/lib/models/project'
import { APIResponse, PaginatedResponse } from '@/types'

export async function GET(request: NextRequest): Promise<NextResponse<APIResponse>> {
  try {
    const { searchParams } = new URL(request.url)
    const published = searchParams.get('published')
    const category = searchParams.get('category')
    const limit = searchParams.get('limit')
    const offset = searchParams.get('offset')
    const search = searchParams.get('search')

    const filters: any = {}

    if (published !== null) {
      filters.published = published === 'true'
    }

    if (category) {
      filters.category = category
    }

    if (limit) {
      filters.limit = parseInt(limit)
    }

    if (offset) {
      filters.offset = parseInt(offset)
    }

    if (search) {
      filters.search = search
    }

    const projects = await ProjectModel.findAll(filters)

    return NextResponse.json({
      success: true,
      data: projects,
    })
  } catch (error) {
    console.error('Failed to fetch projects:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to fetch projects',
          code: 'FETCH_PROJECTS_ERROR',
        },
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest): Promise<NextResponse<APIResponse>> {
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

    const body = await request.json()

    // Validate required fields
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

    // Validate category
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

    // Validate technologies
    if (!body.technologies || !Array.isArray(body.technologies)) {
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

    // Prepare project data
    const projectData = {
      title: body.title.trim(),
      overview: body.overview.trim(),
      category: body.category,
      technologies: body.technologies.filter((tech: string) => tech && tech.trim()),
      links: body.links || [],
      video_embeds: body.video_embeds || [],
      is_published: body.is_published || false,
      sort_order: body.sort_order || 0,
    }

    const project = await ProjectModel.create(projectData)

    return NextResponse.json(
      {
        success: true,
        data: project,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Failed to create project:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to create project',
          code: 'CREATE_PROJECT_ERROR',
        },
      },
      { status: 500 }
    )
  }
}
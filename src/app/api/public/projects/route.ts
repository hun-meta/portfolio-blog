import { NextRequest, NextResponse } from 'next/server'
import { ProjectModel } from '@/lib/models/project'
import { APIResponse } from '@/types'

export async function GET(request: NextRequest): Promise<NextResponse<APIResponse>> {
  try {
    const { searchParams } = new URL(request.url)
    const category = searchParams.get('category')
    const technology = searchParams.get('technology')
    const limit = searchParams.get('limit')
    const offset = searchParams.get('offset')
    const sortBy = searchParams.get('sort')

    const filters: any = {
      published: true, // Only return published projects for public API
    }

    if (category) {
      filters.category = category
    }

    if (technology) {
      filters.technology = technology
    }

    if (limit) {
      filters.limit = parseInt(limit)
    }

    if (offset) {
      filters.offset = parseInt(offset)
    }

    // For public API, default sort is by sort_order, then updated_at
    if (!sortBy || sortBy === 'sort_order') {
      // ProjectModel.findAll already handles this correctly
    } else if (sortBy === 'updated_at') {
      // Custom sorting would be handled here if needed
    }

    const projects = await ProjectModel.findAll(filters)

    return NextResponse.json({
      success: true,
      data: projects,
      meta: {
        count: projects.length,
        category,
        technology,
        limit: limit ? parseInt(limit) : undefined,
        offset: offset ? parseInt(offset) : undefined,
      },
    })
  } catch (error) {
    console.error('Failed to fetch public projects:', error)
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
import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { isAdmin } from '@/lib/auth'
import { ProjectModel } from '@/lib/models/project'
import { APIResponse } from '@/types'

interface ReorderRequest {
  updates: Array<{
    id: string
    sort_order: number
  }>
}

export async function PUT(request: NextRequest): Promise<NextResponse<APIResponse>> {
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

    // Validate request body
    if (!body.updates || !Array.isArray(body.updates)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Updates array is required',
            code: 'VALIDATION_ERROR',
          },
        },
        { status: 400 }
      )
    }

    if (body.updates.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Updates array cannot be empty',
            code: 'VALIDATION_ERROR',
          },
        },
        { status: 400 }
      )
    }

    // Validate each update item
    for (const update of body.updates) {
      if (!update.id || typeof update.sort_order !== 'number') {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: 'Each update must have id and sort_order fields',
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }

      // Validate UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      if (!uuidRegex.test(update.id)) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: `Invalid project ID format: ${update.id}`,
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }

      if (update.sort_order < 0) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: `Invalid sort_order for project ${update.id}: must be non-negative`,
              code: 'VALIDATION_ERROR',
            },
          },
          { status: 400 }
        )
      }
    }

    // Check for duplicate sort_order values
    const sortOrders = body.updates.map(u => u.sort_order)
    const uniqueSortOrders = new Set(sortOrders)
    if (sortOrders.length !== uniqueSortOrders.size) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Duplicate sort_order values are not allowed',
            code: 'VALIDATION_ERROR',
          },
        },
        { status: 400 }
      )
    }

    // Verify all projects exist
    const projectIds = body.updates.map(u => u.id)
    const existingProjects = await Promise.all(
      projectIds.map(id => ProjectModel.findById(id))
    )

    const nonExistentProjects = existingProjects
      .map((project, index) => project ? null : projectIds[index])
      .filter(Boolean)

    if (nonExistentProjects.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: `Projects not found: ${nonExistentProjects.join(', ')}`,
            code: 'NOT_FOUND',
          },
        },
        { status: 404 }
      )
    }

    // Update sort orders
    try {
      await ProjectModel.updateSortOrder(body.updates)
    } catch (error) {
      console.error('Failed to update sort orders:', error)
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Failed to update project sort orders',
            code: 'UPDATE_ERROR',
          },
        },
        { status: 500 }
      )
    }

    // Fetch updated projects to return the new order
    const updatedProjects = await ProjectModel.findAll({
      limit: Math.max(...body.updates.map(u => u.sort_order)) + 1
    })

    // Sort by sort_order to return in the correct order
    updatedProjects.sort((a, b) => a.sort_order - b.sort_order)

    return NextResponse.json({
      success: true,
      data: {
        updated: body.updates.length,
        projects: updatedProjects.filter(p =>
          body.updates.some(u => u.id === p.id)
        ),
      },
    })
  } catch (error) {
    console.error('Failed to reorder projects:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to reorder projects',
          code: 'REORDER_ERROR',
        },
      },
      { status: 500 }
    )
  }
}
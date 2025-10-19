import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { APIResponse } from '@/types'

export async function GET(request: NextRequest): Promise<NextResponse<APIResponse>> {
  try {
    const { searchParams } = new URL(request.url)
    const queryParam = searchParams.get('q')
    const category = searchParams.get('category')
    const limit = searchParams.get('limit')

    // Validate search query
    if (!queryParam || queryParam.trim().length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: 'Search query is required',
            code: 'VALIDATION_ERROR',
          },
        },
        { status: 400 }
      )
    }

    // Build search query
    let queryText = `
      SELECT * FROM portfolio_projects
      WHERE is_published = true
    `
    const queryParams: any[] = []
    let paramIndex = 1

    if (category) {
      queryText += ` AND category = $${paramIndex}`
      queryParams.push(category)
      paramIndex++
    }

    queryText += ` AND (title ILIKE $${paramIndex} OR overview ILIKE $${paramIndex})`
    queryParams.push(`%${queryParam.trim()}%`)
    paramIndex++

    queryText += ` ORDER BY sort_order ASC, updated_at DESC`

    if (limit) {
      const limitNum = parseInt(limit)
      if (limitNum > 0 && limitNum <= 100) { // Reasonable limit
        queryText += ` LIMIT $${paramIndex}`
        queryParams.push(limitNum)
      }
    }

    const projects = await query(queryText, queryParams)

    return NextResponse.json({
      success: true,
      data: projects,
      meta: {
        query: queryParam.trim(),
        count: projects.length,
        category,
      },
    })
  } catch (error) {
    console.error('Failed to search projects:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to search projects',
          code: 'SEARCH_ERROR',
        },
      },
      { status: 500 }
    )
  }
}
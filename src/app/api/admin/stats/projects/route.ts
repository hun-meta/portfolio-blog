import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { isAdmin } from '@/lib/auth'
import { ProjectModel } from '@/lib/models/project'

export async function GET(request: NextRequest): Promise<NextResponse> {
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

    // Get project statistics
    const statistics = await ProjectModel.getStatistics()

    // Get recently updated projects (last 7 days)
    const recentlyUpdated = await ProjectModel.getRecentlyUpdated(7, 10)

    return NextResponse.json({
      success: true,
      data: {
        ...statistics,
        recently_updated: recentlyUpdated.length,
      },
    })
  } catch (error) {
    console.error('Failed to fetch project statistics:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to fetch project statistics',
          code: 'STATS_ERROR',
        },
      },
      { status: 500 }
    )
  }
}
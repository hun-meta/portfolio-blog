import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { isAdmin } from '@/lib/auth'

export async function GET(request: NextRequest): Promise<NextResponse> {
  try {
    const session = await getServerSession()

    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: 'Not authenticated' },
        { status: 401 }
      )
    }

    const admin = isAdmin(session.user.email)

    return NextResponse.json({
      success: true,
      data: {
        isAdmin: admin,
        email: session.user.email,
        name: session.user.name,
      }
    })
  } catch (error) {
    console.error('Admin check error:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}
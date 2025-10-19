import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ChatService } from '@/lib/services/chat'
import { ProjectModel } from '@/lib/models/project'

export async function POST(request: NextRequest) {
  try {
    // Verify user is authenticated and is admin
    const session = await getServerSession(authOptions)
    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: { message: 'Unauthorized' } },
        { status: 401 }
      )
    }

    // Check if user is admin
    const isAdminUser = process.env.ADMIN_EMAILS?.split(',').includes(session.user.email)
    if (!isAdminUser) {
      return NextResponse.json(
        { success: false, error: { message: 'Admin access required' } },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { projectId, message } = body

    if (!projectId || !message) {
      return NextResponse.json(
        { success: false, error: { message: 'Project ID and message are required' } },
        { status: 400 }
      )
    }

    // Validate project exists
    const project = await ProjectModel.findById(projectId)
    if (!project) {
      return NextResponse.json(
        { success: false, error: { message: 'Project not found' } },
        { status: 404 }
      )
    }

    // Get project context for AI
    const projectContext = {
      title: project.title,
      overview: project.overview,
      technologies: project.technologies,
      category: project.category
    }

    // Process the message
    const response = await ChatService.processMessage(
      projectId,
      message,
      projectContext
    )

    return NextResponse.json({
      success: true,
      data: {
        message: response
      }
    })
  } catch (error) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to process message',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      },
      { status: 500 }
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    // Verify user is authenticated and is admin
    const session = await getServerSession(authOptions)
    if (!session?.user?.email) {
      return NextResponse.json(
        { success: false, error: { message: 'Unauthorized' } },
        { status: 401 }
      )
    }

    // Check if user is admin
    const isAdminUser = process.env.ADMIN_EMAILS?.split(',').includes(session.user.email)
    if (!isAdminUser) {
      return NextResponse.json(
        { success: false, error: { message: 'Admin access required' } },
        { status: 403 }
      )
    }

    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get('projectId')

    if (!projectId) {
      return NextResponse.json(
        { success: false, error: { message: 'Project ID is required' } },
        { status: 400 }
      )
    }

    // Get or create chat session
    const chatSession = await ChatService.getOrCreateSession(projectId)

    return NextResponse.json({
      success: true,
      data: {
        session: chatSession
      }
    })
  } catch (error) {
    console.error('Chat session API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to get chat session',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      },
      { status: 500 }
    )
  }
}
import { NextRequest, NextResponse } from 'next/server'
import { ChatService } from '@/lib/services/chat'
import { ProjectModel } from '@/lib/models/project'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { projectId, message } = body

    if (!projectId || !message) {
      return NextResponse.json(
        { success: false, error: { message: 'Project ID and message are required' } },
        { status: 400 }
      )
    }

    // Validate project exists and is published
    const project = await ProjectModel.findById(projectId)
    if (!project || !project.is_published) {
      return NextResponse.json(
        { success: false, error: { message: 'Project not found or not published' } },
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
    console.error('Public Chat API error:', error)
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
    const { searchParams } = new URL(request.url)
    const projectId = searchParams.get('projectId')

    if (!projectId) {
      return NextResponse.json(
        { success: false, error: { message: 'Project ID is required' } },
        { status: 400 }
      )
    }

    // Validate project exists and is published
    const project = await ProjectModel.findById(projectId)
    if (!project || !project.is_published) {
      return NextResponse.json(
        { success: false, error: { message: 'Project not found or not published' } },
        { status: 404 }
      )
    }

    // Get or create chat session
    const chatSession = await ChatService.getOrCreateSession(projectId)

    // Get suggested questions for the project
    const suggestedQuestions = await ChatService.generateSuggestedQuestions({
      title: project.title,
      overview: project.overview,
      technologies: project.technologies,
      category: project.category
    })

    return NextResponse.json({
      success: true,
      data: {
        session: chatSession,
        suggestedQuestions
      }
    })
  } catch (error) {
    console.error('Public Chat session API error:', error)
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
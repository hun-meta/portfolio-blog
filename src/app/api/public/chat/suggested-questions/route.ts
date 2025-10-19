import { NextRequest, NextResponse } from 'next/server'
import { ChatService } from '@/lib/services/chat'
import { ProjectModel } from '@/lib/models/project'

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

    // Generate suggested questions for the project
    const suggestedQuestions = await ChatService.generateSuggestedQuestions({
      title: project.title,
      overview: project.overview,
      technologies: project.technologies,
      category: project.category
    })

    return NextResponse.json({
      success: true,
      data: {
        suggestedQuestions
      }
    })
  } catch (error) {
    console.error('Suggested questions API error:', error)
    return NextResponse.json(
      {
        success: false,
        error: {
          message: 'Failed to generate suggested questions',
          details: error instanceof Error ? error.message : 'Unknown error'
        }
      },
      { status: 500 }
    )
  }
}
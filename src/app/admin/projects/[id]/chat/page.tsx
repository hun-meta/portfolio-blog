'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ChatSession, ChatMessage as ChatMessageType } from '@/types'
import { ProjectModel } from '@/lib/models/project'
import { ChatService } from '@/lib/services/chat'
import ChatInterface from '@/components/ai/ChatInterface'
import { ArrowLeftIcon, DocumentTextIcon } from '@heroicons/react/24/outline'

export default function AdminChatPage() {
  const params = useParams()
  const router = useRouter()
  const projectId = params.id as string

  const [project, setProject] = useState<any>(null)
  const [session, setSession] = useState<ChatSession | null>(null)
  const [messages, setMessages] = useState<ChatMessageType[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (projectId) {
      loadProjectAndChat()
    }
  }, [projectId])

  const loadProjectAndChat = async () => {
    try {
      // Load project
      const projectData = await ProjectModel.findById(projectId)
      if (!projectData) {
        setError('Project not found')
        return
      }
      setProject(projectData)

      // Load chat session
      const chatSession = await ChatService.getOrCreateSession(projectId)
      setSession(chatSession)
      setMessages(chatSession.messages)
    } catch (err) {
      console.error('Failed to load project and chat:', err)
      setError('Failed to load project')
    }
  }

  const handleSendMessage = async (message: string) => {
    if (!session || !project) return

    setIsLoading(true)
    setError(null)

    try {
      const projectContext = {
        title: project.title,
        overview: project.overview,
        technologies: project.technologies,
        category: project.category
      }

      const response = await ChatService.processMessage(
        projectId,
        message,
        projectContext
      )

      // Update messages
      const updatedSession = await ChatService.getOrCreateSession(projectId)
      setSession(updatedSession)
      setMessages(updatedSession.messages)
    } catch (err) {
      console.error('Failed to send message:', err)
      setError('Failed to send message')
    } finally {
      setIsLoading(false)
    }
  }

  if (error && !project) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
            <DocumentTextIcon className="w-8 h-8 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Error</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={() => router.back()}
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <ArrowLeftIcon className="w-4 h-4 mr-2" />
            Go Back
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.back()}
                className="inline-flex items-center px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              >
                <ArrowLeftIcon className="w-4 h-4 mr-2" />
                Back to Project
              </button>
              <div className="h-6 w-px bg-gray-300" />
              <div>
                <h1 className="text-lg font-semibold text-gray-900">AI Chat Assistant</h1>
                {project && (
                  <p className="text-sm text-gray-500">Project: {project.title}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Project Info Sidebar */}
          <div className="lg:col-span-1">
            {project && (
              <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Project Context</h2>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-gray-700">Title</h3>
                    <p className="mt-1 text-sm text-gray-900">{project.title}</p>
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-gray-700">Category</h3>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 mt-1">
                      {project.category}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-gray-700">Overview</h3>
                    <p className="mt-1 text-sm text-gray-900 line-clamp-4">
                      {project.overview}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-2">Technologies</h3>
                    <div className="flex flex-wrap gap-1">
                      {project.technologies.map((tech: string, index: number) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-800"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {session && (
                    <div>
                      <h3 className="text-sm font-medium text-gray-700 mb-2">Chat Statistics</h3>
                      <div className="space-y-1 text-sm text-gray-600">
                        <p>Total Messages: {session.messages.length}</p>
                        <p>
                          Created: {new Date(session.created_at).toLocaleDateString()}
                        </p>
                        <p>
                          Last Updated: {new Date(session.updated_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Chat Interface */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow h-[700px]">
              {project && (
                <ChatInterface
                  projectId={projectId}
                  projectContext={{
                    title: project.title,
                    overview: project.overview,
                    technologies: project.technologies,
                    category: project.category
                  }}
                  messages={messages}
                  onSendMessage={handleSendMessage}
                  isLoading={isLoading}
                  className="h-full"
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
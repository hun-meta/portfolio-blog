'use client'

import { useState, useEffect } from 'react'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { PortfolioProject, ProjectFormData } from '@/types'
import ProjectForm from '@/components/admin/ProjectForm'
import ProjectList from '@/components/admin/ProjectList'
import MediaManager from '@/components/admin/MediaManager'

type View = 'list' | 'create' | 'edit' | 'media'

export default function ProjectsAdminPage() {
  const [view, setView] = useState<View>('list')
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [notification, setNotification] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  // Check authentication on client side
  useEffect(() => {
    const checkAuth = async () => {
      const response = await fetch('/api/auth/session')
      const session = await response.json()

      if (!session || !session.user?.email) {
        redirect('/api/auth/signin')
      }

      // Check if user is admin
      const adminResponse = await fetch('/api/auth/admin')
      const isAdmin = await adminResponse.json()

      if (!isAdmin) {
        redirect('/')
      }
    }

    checkAuth()
  }, [])

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message })
    setTimeout(() => setNotification(null), 5000)
  }

  const handleCreateProject = async (data: ProjectFormData) => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (result.success) {
        showNotification('success', 'Project created successfully')
        setView('list')
      } else {
        throw new Error(result.error?.message || 'Failed to create project')
      }
    } catch (error) {
      showNotification('error', error instanceof Error ? error.message : 'Failed to create project')
    } finally {
      setIsLoading(false)
    }
  }

  const handleUpdateProject = async (data: ProjectFormData) => {
    if (!selectedProject) return

    setIsLoading(true)
    try {
      const response = await fetch(`/api/projects/${selectedProject.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      })

      const result = await response.json()

      if (result.success) {
        showNotification('success', 'Project updated successfully')
        setView('list')
        setSelectedProject(null)
      } else {
        throw new Error(result.error?.message || 'Failed to update project')
      }
    } catch (error) {
      showNotification('error', error instanceof Error ? error.message : 'Failed to update project')
    } finally {
      setIsLoading(false)
    }
  }

  const handleEditProject = (project: PortfolioProject) => {
    setSelectedProject(project)
    setView('edit')
  }

  const handleDeleteProject = (project: PortfolioProject) => {
    showNotification('success', `Project "${project.title}" deleted successfully`)
  }

  const handleTogglePublished = (project: PortfolioProject) => {
    showNotification(
      'success',
      `Project "${project.title}" ${project.is_published ? 'published' : 'unpublished'}`
    )
  }

  const handleReorderProjects = async (projects: PortfolioProject[]) => {
    try {
      const response = await fetch('/api/projects/reorder', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          updates: projects.map((project, index) => ({
            id: project.id,
            sort_order: index,
          })),
        }),
      })

      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error?.message || 'Failed to reorder projects')
      }
    } catch (error) {
      showNotification('error', error instanceof Error ? error.message : 'Failed to reorder projects')
    }
  }

  const handleManageMedia = (project: PortfolioProject) => {
    setSelectedProject(project)
    setView('media')
  }

  const handleCancel = () => {
    setView('list')
    setSelectedProject(null)
  }

  const renderNavigation = () => (
    <div className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <h1 className="text-xl font-semibold text-gray-900">Project Management</h1>
            {selectedProject && view !== 'list' && (
              <span className="ml-4 text-sm text-gray-500">
                {selectedProject.title}
              </span>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {view === 'list' && (
              <>
                <button
                  onClick={() => setView('create')}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  New Project
                </button>
              </>
            )}

            {(view === 'edit' || view === 'media') && (
              <button
                onClick={handleCancel}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
              >
                Back to List
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )

  const renderNotification = () => {
    if (!notification) return null

    return (
      <div className={`fixed top-4 right-4 z-50 p-4 rounded-md shadow-lg ${
        notification.type === 'success'
          ? 'bg-green-50 border border-green-200'
          : 'bg-red-50 border border-red-200'
      }`}>
        <div className="flex">
          <div className="flex-shrink-0">
            {notification.type === 'success' ? (
              <svg className="h-5 w-5 text-green-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            ) : (
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            )}
          </div>
          <div className="ml-3">
            <p className={`text-sm font-medium ${
              notification.type === 'success' ? 'text-green-800' : 'text-red-800'
            }`}>
              {notification.message}
            </p>
          </div>
          <div className="ml-auto pl-3">
            <button
              onClick={() => setNotification(null)}
              className={`-mx-1.5 -my-1.5 p-1.5 inline-flex ${
                notification.type === 'success' ? 'text-green-500 hover:text-green-600' : 'text-red-500 hover:text-red-600'
              }`}
            >
              <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    )
  }

  const renderContent = () => {
    switch (view) {
      case 'list':
        return (
          <div className="p-6">
            <ProjectList
              onEdit={handleEditProject}
              onDelete={handleDeleteProject}
              onTogglePublished={handleTogglePublished}
              onReorder={handleReorderProjects}
            />
          </div>
        )

      case 'create':
        return (
          <div className="p-6 max-w-4xl mx-auto">
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">Create New Project</h2>
              </div>
              <div className="px-6 py-4">
                <ProjectForm
                  onSubmit={handleCreateProject}
                  onCancel={handleCancel}
                  isLoading={isLoading}
                />
              </div>
            </div>
          </div>
        )

      case 'edit':
        return (
          <div className="p-6 max-w-4xl mx-auto">
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200">
                <h2 className="text-lg font-medium text-gray-900">Edit Project</h2>
              </div>
              <div className="px-6 py-4">
                {selectedProject && (
                  <ProjectForm
                    project={selectedProject}
                    onSubmit={handleUpdateProject}
                    onCancel={handleCancel}
                    isLoading={isLoading}
                  />
                )}
              </div>
            </div>
          </div>
        )

      case 'media':
        return (
          <div className="p-6">
            {selectedProject && (
              <div className="bg-white rounded-lg shadow">
                <div className="px-6 py-4 border-b border-gray-200">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-medium text-gray-900">Media Assets</h2>
                    <span className="text-sm text-gray-500">
                      {selectedProject.title}
                    </span>
                  </div>
                </div>
                <MediaManager
                  projectId={selectedProject.id}
                  onMediaUpdate={() => {
                    showNotification('success', 'Media assets updated')
                  }}
                />
              </div>
            )}
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {renderNavigation()}
      {renderContent()}
      {renderNotification()}
    </div>
  )
}
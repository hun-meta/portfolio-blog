'use client'

import { useState, useEffect } from 'react'
import { PortfolioProject } from '@/types'
import ProjectCard from './ProjectCard'

interface ProjectGridProps {
  projects: PortfolioProject[]
  loading?: boolean
  error?: string | null
  onProjectClick?: (project: PortfolioProject) => void
  emptyMessage?: string
  emptyDescription?: string
}

export default function ProjectGrid({
  projects,
  loading = false,
  error = null,
  onProjectClick,
  emptyMessage = 'No projects found',
  emptyDescription = 'Check back later for new portfolio projects',
}: ProjectGridProps) {
  const [visibleProjects, setVisibleProjects] = useState<PortfolioProject[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const projectsPerPage = 9

  useEffect(() => {
    setVisibleProjects(projects.slice(0, projectsPerPage))
    setCurrentPage(1)
  }, [projects])

  const loadMore = () => {
    const nextPage = currentPage + 1
    const startIndex = (nextPage - 1) * projectsPerPage
    const endIndex = startIndex + projectsPerPage
    const newProjects = projects.slice(startIndex, endIndex)

    setVisibleProjects(prev => [...prev, ...newProjects])
    setCurrentPage(nextPage)
  }

  const hasMoreProjects = visibleProjects.length < projects.length
  const showingCount = visibleProjects.length
  const totalCount = projects.length

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-600">Loading projects...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-16">
        <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <h3 className="text-lg font-medium text-gray-900 mb-2">Unable to load projects</h3>
        <p className="text-gray-600">{error}</p>
      </div>
    )
  }

  if (projects.length === 0) {
    return (
      <div className="text-center py-16">
        <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
        </svg>
        <h3 className="text-lg font-medium text-gray-900 mb-2">{emptyMessage}</h3>
        <p className="text-gray-600">{emptyDescription}</p>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Projects count */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">
          Showing {showingCount} of {totalCount} project{totalCount !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleProjects.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            onClick={onProjectClick}
          />
        ))}
      </div>

      {/* Load More Button */}
      {hasMoreProjects && (
        <div className="text-center">
          <button
            onClick={loadMore}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
          >
            Load More Projects
          </button>
        </div>
      )}

      {/* Showing all indicator */}
      {!hasMoreProjects && visibleProjects.length > projectsPerPage && (
        <div className="text-center text-sm text-gray-500">
          Showing all {totalCount} projects
        </div>
      )}
    </div>
  )
}
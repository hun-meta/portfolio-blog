'use client'

import { useState, useEffect, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import PortfolioHero from '@/components/public/PortfolioHero'
import ProjectGrid from '@/components/public/ProjectGrid'
import SearchBar from '@/components/public/SearchBar'
import CategoryFilter from '@/components/public/CategoryFilter'
import ProjectDetail from '@/components/public/ProjectDetail'
import { PortfolioProject } from '@/types'

function PortfolioContent() {
  const [projects, setProjects] = useState<PortfolioProject[]>([])
  const [filteredProjects, setFilteredProjects] = useState<PortfolioProject[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [categories, setCategories] = useState<any[]>([])

  const searchParams = useSearchParams()
  const currentQuery = searchParams?.get('q') || ''
  const currentCategory = searchParams?.get('category') || 'all'

  useEffect(() => {
    fetchProjects()
  }, [])

  useEffect(() => {
    setSearchQuery(currentQuery)
  }, [currentQuery])

  useEffect(() => {
    setSelectedCategory(currentCategory)
  }, [currentCategory])

  useEffect(() => {
    filterProjects()
  }, [projects, searchQuery, selectedCategory])

  const fetchProjects = async () => {
    try {
      setLoading(true)
      setError(null)

      const params = new URLSearchParams()
      params.append('published', 'true')

      const response = await fetch(`/api/public/projects?${params}`)
      if (!response.ok) {
        throw new Error('Failed to fetch projects')
      }

      const data = await response.json()
      if (data.success) {
        setProjects(data.data)

        // Calculate category counts
        const categoryCounts = data.data.reduce((acc: any, project: PortfolioProject) => {
          acc[project.category] = (acc[project.category] || 0) + 1
          return acc
        }, {})

        const allCategories = [
          { value: 'all', label: 'All Categories', count: data.data.length },
          { value: 'web-app', label: 'Web Applications', count: categoryCounts['web-app'] || 0 },
          { value: 'mobile-app', label: 'Mobile Applications', count: categoryCounts['mobile-app'] || 0 },
          { value: 'api', label: 'APIs & Services', count: categoryCounts['api'] || 0 },
          { value: 'tool', label: 'Tools & Utilities', count: categoryCounts['tool'] || 0 },
          { value: 'other', label: 'Other', count: categoryCounts['other'] || 0 },
        ]

        setCategories(allCategories)
      } else {
        throw new Error(data.error?.message || 'Failed to fetch projects')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const filterProjects = async () => {
    if (!searchQuery && selectedCategory === 'all') {
      setFilteredProjects(projects)
      return
    }

    try {
      setError(null)

      const params = new URLSearchParams()
      if (searchQuery.trim()) {
        params.append('q', searchQuery.trim())
      }
      if (selectedCategory !== 'all') {
        params.append('category', selectedCategory)
      }

      let filteredData: PortfolioProject[]

      if (searchQuery.trim()) {
        // Use search API when there's a search query
        const response = await fetch(`/api/public/projects/search?${params}`)
        if (!response.ok) {
          throw new Error('Failed to search projects')
        }

        const data = await response.json()
        if (data.success) {
          filteredData = data.data
        } else {
          throw new Error(data.error?.message || 'Failed to search projects')
        }
      } else {
        // Filter by category locally when no search query
        filteredData = projects.filter(project =>
          selectedCategory === 'all' || project.category === selectedCategory
        )
      }

      setFilteredProjects(filteredData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setFilteredProjects(projects) // Fallback to all projects
    }
  }

  const handleProjectClick = (project: PortfolioProject) => {
    setSelectedProject(project)
    // Update URL to include project slug
    const slug = project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    window.history.pushState({}, '', `/projects/${slug}`)
  }

  const handleBackToPortfolio = () => {
    setSelectedProject(null)
    window.history.pushState({}, '', '/')
  }

  const handleSearch = (query: string) => {
    setSearchQuery(query)
    // Update URL
    const params = new URLSearchParams(searchParams?.toString() || '')
    if (query.trim()) {
      params.set('q', query.trim())
    } else {
      params.delete('q')
    }
    window.history.pushState({}, '', `?${params.toString()}`)
  }

  const handleCategoryChange = (category: string) => {
    setSelectedCategory(category)
    // Update URL
    const params = new URLSearchParams(searchParams?.toString() || '')
    if (category !== 'all') {
      params.set('category', category)
    } else {
      params.delete('category')
    }
    window.history.pushState({}, '', `?${params.toString()}`)
  }

  // Show project detail if a project is selected
  if (selectedProject) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
          <ProjectDetail
            project={selectedProject}
            onBack={handleBackToPortfolio}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <PortfolioHero />

      {/* Main Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="space-y-8">
          {/* Search and Filters */}
          <div className="space-y-6">
            {/* Search Bar */}
            <div className="max-w-2xl mx-auto">
              <SearchBar
                value={searchQuery}
                onSearch={handleSearch}
                placeholder="Search projects by title or description..."
              />
            </div>

            {/* Category Filter */}
            <div className="flex justify-center">
              <CategoryFilter
                categories={categories}
                selectedCategory={selectedCategory}
                onFilterChange={handleCategoryChange}
              />
            </div>
          </div>

          {/* Results Summary */}
          {(searchQuery || selectedCategory !== 'all') && (
            <div className="text-center">
              <p className="text-gray-600">
                {searchQuery && (
                  <>Searching for "{searchQuery}" </>
                )}
                {searchQuery && selectedCategory !== 'all' && (
                  <>in </>
                )}
                {selectedCategory !== 'all' && (
                  <>{categories.find(c => c.value === selectedCategory)?.label}</>
                )}
                {!searchQuery && selectedCategory !== 'all' && (
                  <>Showing all </>
                )}
                {filteredProjects.length} project{filteredProjects.length !== 1 ? 's' : ''}
              </p>
            </div>
          )}

          {/* Projects Grid */}
          <ProjectGrid
            projects={filteredProjects}
            loading={loading}
            error={error}
            onProjectClick={handleProjectClick}
            emptyMessage={
              searchQuery || selectedCategory !== 'all'
                ? 'No projects found matching your criteria'
                : 'No projects available yet'
            }
            emptyDescription={
              searchQuery || selectedCategory !== 'all'
                ? 'Try adjusting your filters or search terms'
                : 'Check back later for new portfolio projects'
            }
          />
        </div>
      </div>
    </div>
  )
}

export default function PortfolioPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    }>
      <PortfolioContent />
    </Suspense>
  )
}
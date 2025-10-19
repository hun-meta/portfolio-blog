'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'

interface TechnologyFilterProps {
  technologies: string[]
  selectedTechnologies?: string[]
  onFilterChange?: (technologies: string[]) => void
  maxVisible?: number
  className?: string
}

export default function TechnologyFilter({
  technologies,
  selectedTechnologies = [],
  onFilterChange,
  maxVisible = 10,
  className = '',
}: TechnologyFilterProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [showAll, setShowAll] = useState(false)

  // Get current selections from URL or props
  const currentSelected = onFilterChange
    ? selectedTechnologies
    : searchParams?.get('technologies')?.split(',').filter(Boolean) || []

  const visibleTechnologies = showAll
    ? technologies
    : technologies.slice(0, maxVisible)

  const handleTechnologyToggle = (technology: string) => {
    let newSelected: string[]

    if (currentSelected.includes(technology)) {
      // Remove technology
      newSelected = currentSelected.filter(t => t !== technology)
    } else {
      // Add technology
      newSelected = [...currentSelected, technology]
    }

    // Update URL if no onFilterChange callback provided
    if (!onFilterChange) {
      const params = new URLSearchParams(searchParams?.toString() || '')

      if (newSelected.length > 0) {
        params.set('technologies', newSelected.join(','))
      } else {
        params.delete('technologies')
      }

      // Reset to first page when filtering
      params.delete('page')

      router.push(`?${params.toString()}`)
    } else {
      onFilterChange(newSelected)
    }
  }

  const handleClearAll = () => {
    // Update URL if no onFilterChange callback provided
    if (!onFilterChange) {
      const params = new URLSearchParams(searchParams?.toString() || '')
      params.delete('technologies')
      params.delete('page')
      router.push(`?${params.toString()}`)
    } else {
      onFilterChange([])
    }
  }

  const hasMore = technologies.length > maxVisible

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Technology Pills */}
      <div className="flex flex-wrap gap-2">
        {visibleTechnologies.map((technology) => {
          const isSelected = currentSelected.includes(technology)
          return (
            <button
              key={technology}
              onClick={() => handleTechnologyToggle(technology)}
              className={`
                inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium transition-colors
                ${
                  isSelected
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }
              `}
            >
              {technology}
            </button>
          )
        })}

        {hasMore && !showAll && (
          <button
            onClick={() => setShowAll(true)}
            className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
          >
            +{technologies.length - maxVisible} more
          </button>
        )}
      </div>

      {/* Selection Controls */}
      {currentSelected.length > 0 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            {currentSelected.length} technology{currentSelected.length !== 1 ? 'ies' : ''} selected
          </div>
          <button
            onClick={handleClearAll}
            className="text-sm text-blue-600 hover:text-blue-800 font-medium"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Selected Technologies Summary */}
      {currentSelected.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 bg-blue-50 rounded-lg">
          <span className="text-sm font-medium text-blue-900">Filtering by:</span>
          {currentSelected.map((tech) => (
            <span
              key={tech}
              className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-blue-100 text-blue-800"
            >
              {tech}
              <button
                onClick={() => handleTechnologyToggle(tech)}
                className="ml-1 text-blue-600 hover:text-blue-800"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
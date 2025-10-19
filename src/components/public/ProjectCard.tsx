'use client'

import Image from 'next/image'
import Link from 'next/link'
import { PortfolioProject } from '@/types'

interface ProjectCardProps {
  project: PortfolioProject
  onClick?: (project: PortfolioProject) => void
  className?: string
}

const CATEGORIES = {
  'web-app': 'Web Application',
  'mobile-app': 'Mobile Application',
  'api': 'API/Service',
  'tool': 'Tool/Utility',
  'other': 'Other',
}

const CATEGORY_COLORS = {
  'web-app': 'bg-blue-100 text-blue-800',
  'mobile-app': 'bg-green-100 text-green-800',
  'api': 'bg-purple-100 text-purple-800',
  'tool': 'bg-yellow-100 text-yellow-800',
  'other': 'bg-gray-100 text-gray-800',
}

export default function ProjectCard({ project, onClick, className = '' }: ProjectCardProps) {
  const handleClick = () => {
    if (onClick) {
      onClick(project)
    }
  }

  const primaryImage = project.media_files?.[0]
  const displayTechnologies = project.technologies.slice(0, 3)
  const remainingTechnologies = project.technologies.length > 3 ? project.technologies.length - 3 : 0

  return (
    <article
      className={`bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm hover:shadow-lg transition-shadow duration-300 cursor-pointer group ${className}`}
      onClick={handleClick}
    >
      {/* Image Section */}
      <div className="relative aspect-video bg-gray-100 overflow-hidden">
        {primaryImage ? (
          <Image
            src={primaryImage}
            alt={project.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="mt-2 text-sm text-gray-500">No image available</p>
            </div>
          </div>
        )}
      </div>

      {/* Content Section */}
      <div className="p-6">
        {/* Title and Category */}
        <div className="flex items-start justify-between mb-3">
          <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2">
            {project.title}
          </h3>
          <span className={`px-2 py-1 text-xs font-medium rounded-full ${CATEGORY_COLORS[project.category as keyof typeof CATEGORY_COLORS]} flex-shrink-0 ml-2`}>
            {CATEGORIES[project.category as keyof typeof CATEGORIES]}
          </span>
        </div>

        {/* Overview */}
        <p className="text-gray-600 text-sm mb-4 line-clamp-3">
          {project.overview}
        </p>

        {/* Technologies */}
        <div className="mb-4">
          <div className="flex flex-wrap gap-2">
            {displayTechnologies.map((tech, index) => (
              <span
                key={index}
                className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded-md"
              >
                {tech}
              </span>
            ))}
            {remainingTechnologies > 0 && (
              <span className="px-2 py-1 text-xs bg-gray-100 text-gray-500 rounded-md">
                +{remainingTechnologies}
              </span>
            )}
          </div>
        </div>

        {/* Links */}
        {project.links && project.links.length > 0 && (
          <div className="flex gap-3 pt-4 border-t border-gray-100">
            {project.links.slice(0, 2).map((link, index) => (
              <Link
                key={index}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800 transition-colors"
                onClick={(e) => e.stopPropagation()} // Prevent card click
              >
                {link.type === 'github' && (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
                  </svg>
                )}
                {link.type === 'demo' && (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
                {link.type === 'website' && (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                  </svg>
                )}
                {link.title}
              </Link>
            ))}
            {project.links.length > 2 && (
              <span className="text-sm text-gray-500">
                +{project.links.length - 2} more
              </span>
            )}
          </div>
        )}

        {/* Updated Date */}
        <div className="text-xs text-gray-400 mt-4 pt-4 border-t border-gray-100">
          Updated {new Date(project.updated_at).toLocaleDateString()}
        </div>
      </div>
    </article>
  )
}